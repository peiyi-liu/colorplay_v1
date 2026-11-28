-- Bound planning work for the existing student read selectors. ALTER preserves
-- their SQL, signatures, owners, ACLs, security mode and pinned search_path.
alter function public.chapter_content_is_available(uuid)
  set join_collapse_limit = 4;
alter function public.learning_progress_for(uuid, uuid)
  set join_collapse_limit = 4;

-- Small published taxonomy tables may never reach automatic analyze thresholds.
-- Refresh statistics only; no content, learner facts, access rules or caches change.
analyze public.courses, public.chapters, public.sections, public.subtopics,
  public.assessment_banks, public.questions, public.review_cards;
