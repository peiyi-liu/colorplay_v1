-- A chapter with incomplete current review cards cannot unlock the next
-- chapter. Skip mastery calculation until that prerequisite is satisfied.
create or replace function public.grant_next_chapter_if_completed(
  p_user_id uuid,
  p_source_chapter_id uuid
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  completion_record record;
  next_chapter_id uuid;
begin
  if not exists (
    select 1
    from public.review_completion_for(p_user_id, p_source_chapter_id) review
    having sum(review.total_count) > 0
      and sum(review.completed_count) = sum(review.total_count)
  ) then
    return;
  end if;

  select * into completion_record
  from public.student_chapter_completion(p_user_id, p_source_chapter_id);

  if not coalesce(completion_record.is_complete, false) then
    return;
  end if;

  select candidate.id into next_chapter_id
  from public.chapters source
  join public.chapters candidate
    on candidate.course_id = source.course_id
   and candidate.status = 'published'
   and candidate.sort_order > source.sort_order
  where source.id = p_source_chapter_id
  order by candidate.sort_order, candidate.id
  limit 1;

  if next_chapter_id is null then
    return;
  end if;

  insert into public.student_chapter_unlocks (
    user_id,
    chapter_id,
    source_chapter_id,
    rules_version
  )
  values (
    p_user_id,
    next_chapter_id,
    p_source_chapter_id,
    '2026-08-sequence-1'
  )
  on conflict (user_id, chapter_id) do nothing;
end;
$$;
