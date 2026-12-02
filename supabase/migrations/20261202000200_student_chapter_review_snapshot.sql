-- Return one authorized chapter review snapshot in a single Data API transaction.
create function public.get_student_chapter_review_snapshot(p_chapter_id uuid)
returns jsonb
language sql
stable
security invoker
set search_path = pg_catalog, public
as $$
  with review as materialized (
    select public.get_accessible_chapter_review(p_chapter_id) as sections
  )
  select jsonb_build_object(
    'sections', review.sections,
    'progress', coalesce((
      select jsonb_agg(to_jsonb(progress) order by progress.scope, progress.subtopic_id)
      from public.get_learning_progress(p_chapter_id) progress
    ), '[]'::jsonb),
    'completions', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'review_card_id', completion.review_card_id,
          'card_version', completion.card_version
        ) order by completion.review_card_id, completion.card_version
      )
      from public.review_progress completion
      where completion.user_id = (select auth.uid())
        and completion.review_card_id in (
          select (card.item ->> 'id')::uuid
          from jsonb_array_elements(review.sections) section(item)
          cross join lateral jsonb_array_elements(section.item -> 'subtopics') subtopic(item)
          cross join lateral jsonb_array_elements(subtopic.item -> 'review_cards') card(item)
        )
    ), '[]'::jsonb)
  )
  from review;
$$;

revoke all on function public.get_student_chapter_review_snapshot(uuid) from public, anon;
grant execute on function public.get_student_chapter_review_snapshot(uuid) to authenticated;
