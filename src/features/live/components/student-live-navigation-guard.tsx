import { useContext, useEffect } from 'react';
import { useBlocker } from 'react-router-dom';

import { AuthContext } from '../../auth/context/auth-context';

export function StudentLiveNavigationGuard({
  active,
}: Readonly<{ active: boolean }>) {
  const auth = useContext(AuthContext);
  const protectedSession = active && (!auth || auth.status === 'authenticated');
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      protectedSession && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (!protectedSession) {
      blocker.reset();
      return;
    }
    const notice = window.setTimeout(() => {
      blocker.reset();
    }, 3500);
    return () => {
      window.clearTimeout(notice);
    };
  }, [protectedSession, blocker]);

  return protectedSession && blocker.state === 'blocked' ? (
    <p className="live-student-navigation-notice" role="status">
      Live 課堂進行中，請等主持人結束後再離開。
    </p>
  ) : null;
}
