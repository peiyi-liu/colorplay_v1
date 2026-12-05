begin;

set local search_path = public, extensions;
select plan(7);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) values (
  '00000000-0000-0000-0000-000000000000',
  '92000000-0000-4000-8000-000000000001',
  'authenticated', 'authenticated', 'section.challenge.review@colorplay.test',
  '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(),
  '', '', '', ''
);

select set_config('request.jwt.claim.sub', '92000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select is(
  (select item -> 'challenge_review' from jsonb_array_elements(
    public.get_accessible_chapter_review('21000000-0000-0000-0000-000000000003')
  ) item where item ->> 'stable_code' = 'sheet-3-3'),
  '{"completed":0,"required":2,"can_start":false}'::jsonb,
  'the section review read reports the server-owned locked state'
);

select throws_ok(
  $$select public.create_quiz_session(
    '967be3d6-dce0-9f74-b426-77eb3b8cc48a',
    '92000000-0000-4000-8000-000000000010'
  )$$,
  'P0001', 'SECTION_REVIEW_REQUIRED',
  'a student with unread required cards cannot start the section challenge'
);

select is(
  (select count(*) from public.quiz_sessions
    where client_request_id = '92000000-0000-4000-8000-000000000010'),
  0::bigint,
  'a denied start does not create a session'
);

select public.complete_review_card(
  (select id from public.review_cards
    where subtopic_id = '776c7d9d-fa82-bd21-24e0-15f0b14aaa31'
      and status = 'published' order by sort_order, id limit 1),
  '92000000-0000-4000-8000-000000000020'
);

select throws_ok(
  $$select public.create_quiz_session(
    '967be3d6-dce0-9f74-b426-77eb3b8cc48a',
    '92000000-0000-4000-8000-000000000011'
  )$$,
  'P0001', 'SECTION_REVIEW_REQUIRED',
  'a partially completed section remains blocked'
);

select public.complete_review_card(
  (select id from public.review_cards
    where subtopic_id = '776c7d9d-fa82-bd21-24e0-15f0b14aaa31'
      and status = 'published' order by sort_order, id offset 1 limit 1),
  '92000000-0000-4000-8000-000000000021'
);

select is(
  (select item -> 'challenge_review' from jsonb_array_elements(
    public.get_accessible_chapter_review('21000000-0000-0000-0000-000000000003')
  ) item where item ->> 'stable_code' = 'sheet-3-3'),
  '{"completed":2,"required":2,"can_start":true}'::jsonb,
  'the same section becomes available after both current cards are completed'
);

select set_config('test.section.start', public.create_quiz_session(
  '967be3d6-dce0-9f74-b426-77eb3b8cc48a',
  '92000000-0000-4000-8000-000000000012'
)::text, true);

select is(
  current_setting('test.section.start')::jsonb ->> 'question_count', '10',
  'the completed student receives the normal ten-question challenge'
);

select is(
  public.create_quiz_session(
    '967be3d6-dce0-9f74-b426-77eb3b8cc48a',
    '92000000-0000-4000-8000-000000000012'
  ) ->> 'session_id',
  current_setting('test.section.start')::jsonb ->> 'session_id',
  'a successful request replay returns the existing session'
);

select * from finish();
rollback;
