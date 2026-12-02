import { useQuery } from '@tanstack/react-query';
import { Navigate, useSearchParams } from 'react-router-dom';

import { RouteLoading } from '../../../app/boundaries/route-loading';
import { parsePublicEnv } from '../../../lib/config/public-env';
import { getBrowserSupabaseClient } from '../../../lib/supabase/browser-client';
import { useAuth } from '../../auth/context/auth-context';
import { useMyProfile } from '../../profile/hooks/use-my-profile';
import { activeStudentLiveStates } from '../lib/live-phase-view';
import { LiveJoinPage } from './live-join-page';

export function StudentLiveJoinRoute() {
  const auth = useAuth();
  const profile = useMyProfile();
  const [searchParams] = useSearchParams();
  const studentId =
    searchParams.get('manual') !== '1' && profile.data?.role === 'student'
      ? auth.session?.userId
      : undefined;
  const resumableSession = useQuery({
    enabled: Boolean(studentId),
    gcTime: 0,
    queryKey: ['live', 'resumable-student-session', studentId],
    queryFn: async ({ signal }) => {
      if (!studentId) return null;
      const client = getBrowserSupabaseClient(parsePublicEnv(import.meta.env));
      // RLS validates the student's own active membership before returning the
      // session ID. The destination reads its state again before showing it.
      const { data, error } = await client
        .from('live_participants')
        .select('session_id,live_sessions!inner(state)')
        .eq('user_id', studentId)
        .eq('status', 'active')
        .in('live_sessions.state', activeStudentLiveStates)
        .order('joined_at', { ascending: false })
        .limit(1)
        .abortSignal(signal)
        .maybeSingle();
      if (error) throw error;
      return data?.session_id ?? null;
    },
    retry: false,
  });

  if (studentId && resumableSession.isLoading) {
    return <RouteLoading withinMain />;
  }
  if (
    studentId &&
    resumableSession.isSuccess &&
    !resumableSession.isFetching &&
    resumableSession.data
  ) {
    return <Navigate replace to={`/app/live/${resumableSession.data}`} />;
  }
  return (
    <>
      {studentId && resumableSession.isError ? (
        <p role="status">暫時無法確認進行中的課堂，仍可輸入課堂代碼。</p>
      ) : null}
      <LiveJoinPage />
    </>
  );
}
