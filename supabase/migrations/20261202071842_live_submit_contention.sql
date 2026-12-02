-- Student submissions share a session lock, while host phase commands retain
-- FOR UPDATE. Submissions only serialize progress and automatic close, after
-- each participant has written their own answer and score.
create function live_private.finish_live_question(
  p_session public.live_sessions,
  p_question public.live_session_questions
)
returns jsonb
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  payload jsonb;
begin
  insert into public.live_answers (
    session_question_id, participant_id, selected_option_id, answer_status,
    response_ms, score_delta, idempotency_key
  )
  select p_question.id, participant.id, null, 'timeout', null, 0, gen_random_uuid()
  from public.live_participants participant
  where participant.session_id = p_session.id
    and participant.status = 'active'
    and participant.eligible_from_position <= p_question."position"
    and not exists (
      select 1
      from public.live_answers answer
      where answer.session_question_id = p_question.id
        and answer.participant_id = participant.id
    );

  update public.live_session_questions
  set closed_at = clock_timestamp()
  where id = p_question.id;

  update public.live_sessions
  set state = 'question_feedback',
      state_version = state_version + 1,
      updated_at = clock_timestamp()
  where id = p_session.id
  returning * into p_session;

  payload := public.live_feedback_snapshot(p_session, p_question);
  perform public.live_broadcast(p_session.id, payload);
  return payload;
end;
$$;

alter function live_private.finish_live_question(public.live_sessions, public.live_session_questions)
owner to postgres;
revoke all on function live_private.finish_live_question(public.live_sessions, public.live_session_questions)
from public, anon, authenticated;

-- Existing closure callers may fill timeouts and must wait for active answers.
create or replace function public.live_close_open_question(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  session_record public.live_sessions;
  question_record public.live_session_questions;
begin
  select live_session.* into session_record
  from public.live_sessions live_session
  where live_session.id = p_session_id
  for update;
  if session_record.id is null or session_record.state <> 'question_open' then
    return null;
  end if;

  select question.* into question_record
  from public.live_session_questions question
  where question.session_id = session_record.id
    and question."position" = session_record.current_position;
  return live_private.finish_live_question(session_record, question_record);
end;
$$;

create function live_private.publish_answer_progress(
  p_session public.live_sessions,
  p_question public.live_session_questions
)
returns void
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  -- This lock is compatible with the foreign keys acquired by other inserts.
  -- At READ COMMITTED the subsequent queries see prior committed answers.
  perform 1
  from public.live_session_questions question
  where question.id = p_question.id
  for no key update;

  perform live_private.broadcast_answer_progress(
    p_session.id,
    jsonb_build_object(
      'session_id', p_session.id,
      'state', p_session.state,
      'state_version', p_session.state_version,
      'answered_count', (
        select count(*)
        from public.live_answers answer
        where answer.session_question_id = p_question.id
      )
    )
  );

  if not exists (
    select 1
    from public.live_participants participant
    where participant.session_id = p_session.id
      and participant.status = 'active'
      and participant.eligible_from_position <= p_question."position"
      and not exists (
        select 1
        from public.live_answers answer
        where answer.session_question_id = p_question.id
          and answer.participant_id = participant.id
      )
  ) then
    perform live_private.finish_live_question(p_session, p_question);
  end if;
end;
$$;

alter function live_private.publish_answer_progress(public.live_sessions, public.live_session_questions)
owner to postgres;
revoke all on function live_private.publish_answer_progress(public.live_sessions, public.live_session_questions)
from public, anon, authenticated;

create or replace function public.submit_live_answer(
  p_session_question_id uuid,
  p_selected_option_id uuid,
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  current_user_id uuid := auth.uid();
  question_session_id uuid;
  question_record public.live_session_questions;
  session_record public.live_sessions;
  participant_record public.live_participants;
  existing_answer public.live_answers;
  computed_status public.quiz_answer_status;
  computed_response integer;
  computed_delta integer;
  time_limit_ms integer;
  result_payload jsonb;
begin
  if current_user_id is null then
    raise exception using errcode = 'P0001', message = 'AUTH_REQUIRED';
  end if;
  if p_idempotency_key is null then
    raise exception using errcode = 'P0001', message = 'LIVE_INVALID_REQUEST';
  end if;

  select question.session_id into question_session_id
  from public.live_session_questions question
  where question.id = p_session_question_id;
  if question_session_id is null then
    raise exception using errcode = 'P0001', message = 'LIVE_SESSION_NOT_FOUND';
  end if;

  select live_session.* into session_record
  from public.live_sessions live_session
  where live_session.id = question_session_id
  for key share;

  -- Pause and resume may update the deadline while this request is waiting.
  select question.* into question_record
  from public.live_session_questions question
  where question.id = p_session_question_id
    and question.session_id = session_record.id;
  if question_record.id is null then
    raise exception using errcode = 'P0001', message = 'LIVE_SESSION_NOT_FOUND';
  end if;

  select participant.* into participant_record
  from public.live_participants participant
  where participant.session_id = session_record.id
    and participant.user_id = current_user_id
    and participant.status = 'active'
  for update;
  if participant_record.id is null then
    raise exception using errcode = 'P0001', message = 'LIVE_SESSION_NOT_FOUND';
  end if;

  result_payload := jsonb_build_object(
    'recorded', true,
    'session_question_id', question_record.id
  );

  select answer.* into existing_answer
  from public.live_answers answer
  where answer.session_question_id = question_record.id
    and answer.participant_id = participant_record.id;
  if existing_answer.id is not null then
    if existing_answer.idempotency_key = p_idempotency_key then
      return result_payload || jsonb_build_object(
        'streak', (
          select participant.current_streak
          from public.live_participants participant
          where participant.id = participant_record.id
        )
      );
    end if;
    raise exception
      using errcode = 'P0001', message = 'LIVE_ANSWER_ALREADY_SUBMITTED';
  end if;

  if session_record.state <> 'question_open'
    or session_record.current_position <> question_record."position"
    or participant_record.eligible_from_position > question_record."position"
  then
    raise exception using errcode = 'P0001', message = 'LIVE_ANSWER_CLOSED';
  end if;
  if p_selected_option_id is null or not exists (
    select 1
    from jsonb_array_elements(question_record.public_options) option_value
    where (option_value ->> 'id')::uuid = p_selected_option_id
  ) then
    raise exception using errcode = 'P0001', message = 'LIVE_INVALID_OPTION';
  end if;

  if clock_timestamp() > question_record.deadline_at then
    computed_status := 'timeout';
    computed_response := null;
    computed_delta := 0;
    insert into public.live_answers (
      session_question_id, participant_id, selected_option_id, answer_status,
      response_ms, score_delta, idempotency_key
    ) values (
      question_record.id, participant_record.id, null, computed_status,
      computed_response, computed_delta, p_idempotency_key
    );
    perform live_private.publish_answer_progress(session_record, question_record);
    return result_payload || jsonb_build_object('streak', 0);
  end if;

  -- Clamped at zero: a host-VM clock step between the open and the answer
  -- must never turn into a check-constraint 500 on a student's submission.
  computed_response := greatest(0, floor(
    extract(
      epoch from clock_timestamp() - question_record.opened_at
    ) * 1000
  )::integer);
  if p_selected_option_id = question_record.correct_option_id then
    computed_status := 'correct';
    if session_record.rules_version = '2026-07-live-3' then
      -- score = round(150 - 75 * response_ms / time_limit_ms): 150 at
      -- 0 ms, 75 when the whole window is used. The window comes from
      -- the frozen deadline so pauses never shrink it.
      time_limit_ms := greatest(1, round(extract(
        epoch from question_record.deadline_at - question_record.opened_at
      ) * 1000)::integer);
      computed_delta := greatest(75, least(150, round(
        150 - (75 * computed_response)::numeric / time_limit_ms
      )::integer));
    else
      computed_delta := case
        when computed_response <= 5000 then 150
        else 100
      end;
    end if;
  else
    computed_status := 'incorrect';
    computed_delta := 0;
  end if;

  begin
    insert into public.live_answers (
      session_question_id, participant_id, selected_option_id, answer_status,
      response_ms, score_delta, idempotency_key
    ) values (
      question_record.id, participant_record.id, p_selected_option_id,
      computed_status, computed_response, computed_delta, p_idempotency_key
    );
  exception
    when unique_violation then
      select answer.* into existing_answer
      from public.live_answers answer
      where answer.session_question_id = question_record.id
        and answer.participant_id = participant_record.id;
      if existing_answer.idempotency_key = p_idempotency_key then
        return result_payload || jsonb_build_object(
          'streak', (
            select participant.current_streak
            from public.live_participants participant
            where participant.id = participant_record.id
          )
        );
      end if;
      raise exception
        using errcode = 'P0001', message = 'LIVE_ANSWER_ALREADY_SUBMITTED';
  end;

  if computed_delta > 0 then
    update public.live_participants
    set score = score + computed_delta
    where id = participant_record.id;
  end if;

  perform live_private.publish_answer_progress(session_record, question_record);

  return result_payload || jsonb_build_object(
    'streak', (
      select participant.current_streak
      from public.live_participants participant
      where participant.id = participant_record.id
    )
  );
end;
$$;
