-- Share the current review completion rule between section challenge entry
-- and the chapter review read model.
create function content_private.section_challenge_review_for(
  p_user_id uuid,
  p_chapter_id uuid
) returns table (
  section_id uuid,
  completed integer,
  required integer,
  can_start boolean
)
language sql
stable
set search_path = pg_catalog, public
as $$
  select subtopic.section_id,
    sum(review.completed_count)::integer,
    sum(review.total_count)::integer,
    sum(review.total_count) > 0
      and sum(review.completed_count) = sum(review.total_count)
  from public.review_completion_for(p_user_id, p_chapter_id) review
  join public.subtopics subtopic on subtopic.id = review.subtopic_id
  group by subtopic.section_id
$$;

revoke execute on function content_private.section_challenge_review_for(uuid, uuid)
  from public, anon, authenticated;

create or replace function public.create_quiz_session(
  template_id uuid,
  client_request_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  current_user_id uuid := auth.uid();
  existing_session_id uuid;
  new_session_id uuid;
  template_record record;
  inserted_question_count integer;
  session_started_at timestamptz := clock_timestamp();
begin
  if current_user_id is null then
    raise exception using errcode = 'P0001', message = 'AUTH_REQUIRED';
  end if;
  if template_id is null or client_request_id is null then
    raise exception using errcode = 'P0001', message = 'QUIZ_INVALID_REQUEST';
  end if;
  select session.id into existing_session_id
  from public.quiz_sessions session
  where session.user_id = current_user_id
    and session.client_request_id = create_quiz_session.client_request_id;
  if existing_session_id is not null then
    return public.build_quiz_session_payload(existing_session_id);
  end if;
  select template.id, template.question_count, template.section_id,
    chapter.id as chapter_id, chapter.title as chapter_title
  into template_record
  from public.quiz_templates template
  join public.chapters chapter on chapter.id = template.chapter_id
  join public.courses course on course.id = chapter.course_id
  where template.id = create_quiz_session.template_id
    and template.status = 'published' and chapter.status = 'published'
    and course.status = 'published';
  if template_record.id is null then
    raise exception using errcode = 'P0001', message = 'QUIZ_TEMPLATE_NOT_FOUND';
  end if;
  perform public.assert_student_chapter_access(template_record.chapter_id);
  if template_record.section_id is not null and not exists (
    select 1
    from content_private.section_challenge_review_for(
      current_user_id, template_record.chapter_id
    ) review
    where review.section_id = template_record.section_id and review.can_start
  ) then
    raise exception using errcode = 'P0001', message = 'SECTION_REVIEW_REQUIRED';
  end if;
  insert into public.quiz_sessions (
    user_id, template_id, client_request_id, chapter_title, question_count,
    started_at
  ) values (
    current_user_id, template_record.id,
    create_quiz_session.client_request_id, template_record.chapter_title, 1,
    session_started_at
  ) on conflict on constraint quiz_sessions_user_client_request_unique
  do nothing returning id into new_session_id;
  if new_session_id is null then
    select session.id into existing_session_id
    from public.quiz_sessions session
    where session.user_id = current_user_id
      and session.client_request_id = create_quiz_session.client_request_id;
    return public.build_quiz_session_payload(existing_session_id);
  end if;
  with question_candidates as (
    select question.id, question.stable_code, question.version,
      question.prompt, question.explanation, question.duration_seconds,
      random() as random_order
    from content_private.current_assessment_questions question
    where (template_record.section_id is null
        and question.kind = 'CR'
        and question.chapter_id = template_record.chapter_id)
      or (template_record.section_id is not null
        and question.kind = 'QB'
        and question.section_id = template_record.section_id)
  ), selected_questions as (
    select * from question_candidates
    order by random_order limit template_record.question_count
  ), randomized_questions as (
    select selected_questions.*,
      row_number() over (order by random_order)::integer as position
    from selected_questions
  ), question_payloads as (
    select selected.id, selected.stable_code, selected.version,
      selected.prompt, selected.explanation, selected.duration_seconds,
      selected.position,
      jsonb_agg(jsonb_build_object(
        'id', option.id, 'key', option.option_key, 'text', option.option_text,
        'sort_order', option.sort_order
      ) order by option.sort_order) as options,
      (array_agg(option.id order by option.sort_order)
        filter (where option.is_correct))[1] as correct_option_id
    from randomized_questions selected
    join public.question_options option on option.question_id = selected.id
    group by selected.id, selected.stable_code, selected.version,
      selected.prompt, selected.explanation, selected.duration_seconds,
      selected.position
  )
  insert into public.quiz_session_questions (
    session_id, question_id, position, question_stable_code, question_version,
    prompt, explanation, frozen_options, correct_option_id, started_at,
    deadline_at
  )
  select new_session_id, payload.id, payload.position, payload.stable_code,
    payload.version, payload.prompt, payload.explanation, payload.options,
    payload.correct_option_id,
    case when payload.position = 1 then session_started_at end,
    case when payload.position = 1 then session_started_at
      + make_interval(secs => payload.duration_seconds) end
  from question_payloads payload;
  get diagnostics inserted_question_count = row_count;
  if inserted_question_count = 0 then
    raise exception using errcode = 'P0001',
      message = 'QUIZ_TEMPLATE_HAS_NO_QUESTIONS';
  end if;
  update public.quiz_sessions set question_count = inserted_question_count
  where id = new_session_id;
  return public.build_quiz_session_payload(new_session_id);
end;
$$;

create or replace function public.get_accessible_chapter_review(p_chapter_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare v_payload jsonb;
begin
  perform public.assert_student_chapter_access(p_chapter_id);
  with section_reviews as materialized (
    select * from content_private.section_challenge_review_for(
      (select auth.uid()), p_chapter_id
    )
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', section.id, 'stable_code', section.stable_code,
    'title', section.title, 'sort_order', section.sort_order,
    'challenge_review', jsonb_build_object(
      'completed', coalesce(review.completed, 0),
      'required', coalesce(review.required, 0),
      'can_start', coalesce(review.can_start, false)
    ),
    'quiz_template_id', (
      select template.id from public.quiz_templates template
      where template.section_id = section.id and template.status = 'published'
      order by template.created_at, template.id limit 1),
    'subtopics', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', subtopic.id, 'stable_code', subtopic.stable_code,
        'title', subtopic.title, 'sort_order', subtopic.sort_order,
        'review_cards', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'id', card.id, 'group_label', card.group_label,
            'title', card.title, 'content', card.content,
            'version', card.version,
            'requires_recompletion', card.requires_recompletion,
            'sort_order', card.sort_order, 'review_card_media', (
              select coalesce(jsonb_agg(jsonb_build_object(
                'asset_path', case when media.manifest_id is null
                  then media.asset_path
                  else 'content-media:' || media.manifest_id::text end,
                'alt_text', media.alt_text, 'sort_order', media.sort_order
              ) order by media.sort_order, media.id), '[]'::jsonb)
              from public.review_card_media media
              where media.review_card_id = card.id
                and media.card_version = card.version
            )
          ) order by card.sort_order, card.id), '[]'::jsonb)
          from public.review_cards card
          where card.subtopic_id = subtopic.id and card.status = 'published'
        )
      ) order by subtopic.sort_order, subtopic.id), '[]'::jsonb)
      from public.subtopics subtopic
      where subtopic.section_id = section.id
        and subtopic.status = 'published'
        and exists (select 1 from public.review_cards card
          where card.subtopic_id = subtopic.id and card.status = 'published')
    )
  ) order by section.sort_order, section.id), '[]'::jsonb) into v_payload
  from public.sections section
  left join section_reviews review on review.section_id = section.id
  join public.chapters chapter on chapter.id = section.chapter_id
  join public.courses course on course.id = chapter.course_id
  where section.chapter_id = p_chapter_id and section.status = 'published'
    and chapter.status = 'published' and course.status = 'published'
    and exists (select 1 from public.subtopics subtopic
      join public.review_cards card on card.subtopic_id = subtopic.id
      where subtopic.section_id = section.id and subtopic.status = 'published'
        and card.status = 'published');
  return v_payload;
end;
$$;
