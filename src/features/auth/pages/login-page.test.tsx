import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  createMemoryRouter,
  MemoryRouter,
  RouterProvider,
} from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { AuthContext, type AuthContextValue } from '../context/auth-context';
import { AuthRepositoryError } from '../types';
import { ToastProvider } from '../../../components/ui/toast';
import { createProfileRepository } from '../../profile/api/profile-repository';
import { LoginPage } from './login-page';

// 預設讓 profile 查詢失敗:既有測試走「查詢失敗 → 教師工作區」的保守
// fallback(與真實 client 在測試環境的行為一致);admin 導向案再覆寫。
vi.mock('../../profile/api/profile-repository', () => ({
  createProfileRepository: vi.fn(() => ({
    getMyProfile: () => Promise.reject(new Error('unavailable')),
  })),
}));

const validCredentials = {
  account: 'cp045001',
  email: 'learner@colorplay.invalid',
  password: 'fixture-password',
} as const;

const createAuthValue = (
  signIn: AuthContextValue['signIn'] = () => Promise.resolve(),
  signInWithAccount: AuthContextValue['signInWithAccount'] = () =>
    Promise.resolve(),
): AuthContextValue => ({
  session: null,
  signIn,
  signInWithAccount,
  signOut: () => Promise.resolve(),
  status: 'anonymous',
});

const fillEmailBridgeCredentials = async (
  user: ReturnType<typeof userEvent.setup>,
) => {
  await user.type(screen.getByLabelText('帳號'), validCredentials.email);
  await user.type(screen.getByLabelText('密碼'), validCredentials.password);
};

const renderLoginPage = (value: AuthContextValue) =>
  render(
    <MemoryRouter>
      <AuthContext.Provider value={value}>
        <ToastProvider>
          <LoginPage />
        </ToastProvider>
      </AuthContext.Provider>
    </MemoryRouter>,
  );

describe('LoginPage', () => {
  it('呈現桌機迎賓文案與手機公會木牌文案', () => {
    renderLoginPage(createAuthValue());

    expect(screen.getByText('歡迎回來，冒險者。')).toHaveClass(
      'auth-portal__welcome',
    );
    expect(screen.getByText('冒險者公會')).toHaveClass(
      'auth-portal-brand__title',
    );
    expect(
      screen.getByRole('img', { name: 'ColorPlay 藍金寶典' }),
    ).toHaveAttribute('src', '/colorplay-grimoire-pixel.png');
  });

  it('groups labeled inputs and one primary submit action', async () => {
    renderLoginPage(createAuthValue());

    expect(screen.getByLabelText('帳號')).toHaveAttribute('type', 'text');
    expect(screen.getByLabelText('密碼')).toHaveAttribute('type', 'password');
    expect(screen.getAllByRole('button', { name: '登入' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: /^登入$/u })).toHaveTextContent(
      /^登入$/u,
    );

    await userEvent.click(screen.getByRole('button', { name: '登入' }));

    expect(await screen.findByText('請輸入帳號')).toBeVisible();
    expect(screen.getByLabelText('帳號')).toHaveAccessibleDescription(
      '請輸入帳號',
    );
    expect(screen.getByLabelText('密碼')).toHaveAccessibleDescription(
      '請輸入密碼',
    );
  });

  it('keeps the password hidden by default and preserves it while toggling visibility', async () => {
    const user = userEvent.setup();
    renderLoginPage(createAuthValue());

    const password = screen.getByLabelText('密碼');
    await user.type(password, validCredentials.password);

    expect(password).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: '顯示密碼' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    await user.click(screen.getByRole('button', { name: '顯示密碼' }));

    expect(password).toHaveAttribute('type', 'text');
    expect(password).toHaveValue(validCredentials.password);
    expect(screen.getByRole('button', { name: '隱藏密碼' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: '隱藏密碼' }));

    expect(password).toHaveAttribute('type', 'password');
    expect(password).toHaveValue(validCredentials.password);
  });

  it('sends a student account through the account sign-in path', async () => {
    const user = userEvent.setup();
    const signIn = vi.fn(() => Promise.resolve());
    const signInWithAccount = vi.fn(() => Promise.resolve());
    renderLoginPage(createAuthValue(signIn, signInWithAccount));

    await user.type(screen.getByLabelText('帳號'), validCredentials.account);
    await user.type(screen.getByLabelText('密碼'), validCredentials.password);
    await user.click(screen.getByRole('button', { name: '登入' }));

    await waitFor(() => {
      expect(signInWithAccount).toHaveBeenCalledWith({
        account: validCredentials.account,
        password: validCredentials.password,
        portal: 'student',
      });
    });
    expect(signIn).not.toHaveBeenCalled();
  });

  it('keeps the email bridge for identifiers that contain @', async () => {
    const user = userEvent.setup();
    const signIn = vi.fn(() => Promise.resolve());
    const signInWithAccount = vi.fn(() => Promise.resolve());
    renderLoginPage(createAuthValue(signIn, signInWithAccount));

    await fillEmailBridgeCredentials(user);
    await user.click(screen.getByRole('button', { name: '登入' }));

    await waitFor(() => {
      expect(signIn).toHaveBeenCalledWith({
        email: validCredentials.email,
        password: validCredentials.password,
      });
    });
    expect(signInWithAccount).not.toHaveBeenCalled();
  });

  it('lets teacher accounts sign in without a class code field', async () => {
    const user = userEvent.setup();
    const signInWithAccount = vi.fn(() => Promise.resolve());
    renderLoginPage(createAuthValue(undefined, signInWithAccount));

    await user.click(screen.getByRole('radio', { name: '教師端登入' }));
    expect(screen.queryByLabelText('班級序號')).toBeNull();
    expect(screen.queryByText(/班級序號/u)).toBeNull();
    await user.type(screen.getByLabelText('帳號'), 'teacher01');
    await user.type(screen.getByLabelText('密碼'), validCredentials.password);
    await user.click(screen.getByRole('button', { name: '登入' }));

    await waitFor(() => {
      expect(signInWithAccount).toHaveBeenCalledWith({
        account: 'teacher01',
        password: validCredentials.password,
        portal: 'teacher',
      });
    });
  });

  it.each([
    ['AUTH_INVALID_CREDENTIALS', '帳號或密碼不正確'],
    ['AUTH_TIMEOUT', '登入服務回應逾時，請再試一次'],
    ['AUTH_RATE_LIMITED', '登入嘗試過於頻繁，請稍後再試'],
    ['AUTH_NETWORK', '網路連線失敗，請稍後重試'],
    ['AUTH_UNAVAILABLE', '登入服務暫時無法使用，請稍後再試'],
    ['AUTH_UNKNOWN', '登入失敗，請使用追蹤代碼回報'],
  ] as const)('maps %s to a stable safe error', async (code, message) => {
    const user = userEvent.setup();
    const signIn = vi.fn(() => Promise.reject(new AuthRepositoryError(code)));
    renderLoginPage(createAuthValue(signIn));

    await fillEmailBridgeCredentials(user);
    await user.click(screen.getByRole('button', { name: '登入' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByRole('alert')).not.toHaveTextContent(code);
    expect(screen.getByRole('alert')).not.toHaveTextContent(
      validCredentials.email,
    );
  });

  it('contains unknown provider details behind the fallback error', async () => {
    const user = userEvent.setup();
    const signIn = vi.fn(() =>
      Promise.reject(new Error('raw provider detail learner@example.test')),
    );
    renderLoginPage(createAuthValue(signIn));

    await fillEmailBridgeCredentials(user);
    await user.click(screen.getByRole('button', { name: '登入' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '登入失敗，請使用追蹤代碼回報',
    );
    expect(screen.getByRole('alert')).not.toHaveTextContent(
      'raw provider detail',
    );
    expect(screen.getByRole('alert')).not.toHaveTextContent(
      'learner@example.test',
    );
  });

  it('locks a pending submission to one request', async () => {
    let resolveSignIn!: () => void;
    const signIn = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSignIn = resolve;
        }),
    );
    const user = userEvent.setup();
    renderLoginPage(createAuthValue(signIn));

    await fillEmailBridgeCredentials(user);
    const submit = screen.getByRole('button', { name: '登入' });
    await user.click(submit);

    expect(screen.getByRole('button', { name: '登入中…' })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('登入處理中，請稍候');
    await user.click(screen.getByRole('button', { name: '登入中…' }));
    expect(signIn).toHaveBeenCalledOnce();

    resolveSignIn();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '登入' })).toBeEnabled();
    });
  });

  // UAT 0727 #5：登入後不再回跳登入前頁面——學生一律 /app、教師一律 /teacher。
  it('ignores preserved history state and always lands students on /app', async () => {
    const user = userEvent.setup();
    const signIn = vi.fn(() => Promise.resolve());
    const router = createMemoryRouter(
      [
        { element: <LoginPage />, path: '/login' },
        { element: <h1>學習大廳</h1>, path: '/app' },
      ],
      {
        initialEntries: [
          {
            pathname: '/login',
            state: {
              from: {
                hash: '#checkpoint',
                pathname: '/app',
                search: '?chapter=color-theory',
              },
            },
          },
        ],
      },
    );
    render(
      <AuthContext.Provider value={createAuthValue(signIn)}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthContext.Provider>,
    );

    await fillEmailBridgeCredentials(user);
    await user.click(screen.getByRole('button', { name: '登入' }));

    expect(
      await screen.findByRole('heading', { name: '學習大廳' }),
    ).toBeVisible();
    expect(router.state.location).toMatchObject({
      hash: '',
      pathname: '/app',
      search: '',
    });
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('routes a teacher-portal login to the teacher workspace', async () => {
    const user = userEvent.setup();
    const signIn = vi.fn(() => Promise.resolve());
    const router = createMemoryRouter(
      [
        { element: <LoginPage />, path: '/login' },
        { element: <h1>教師工作區</h1>, path: '/teacher' },
      ],
      { initialEntries: ['/login'] },
    );
    render(
      <AuthContext.Provider value={createAuthValue(signIn)}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthContext.Provider>,
    );

    await user.click(screen.getByRole('radio', { name: '教師端登入' }));
    await fillEmailBridgeCredentials(user);
    await user.click(screen.getByRole('button', { name: '登入' }));

    expect(
      await screen.findByRole('heading', { name: '教師工作區' }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe('/teacher');
  });

  it('routes an admin teacher-portal login to the admin console', async () => {
    const user = userEvent.setup();
    const signIn = vi.fn(() => Promise.resolve());
    vi.mocked(createProfileRepository).mockReturnValueOnce({
      getMyProfile: () => Promise.resolve({ role: 'admin' }),
    } as unknown as ReturnType<typeof createProfileRepository>);
    const router = createMemoryRouter(
      [
        { element: <LoginPage />, path: '/login' },
        { element: <h1>管理主控台</h1>, path: '/admin' },
      ],
      { initialEntries: ['/login'] },
    );
    render(
      <AuthContext.Provider value={createAuthValue(signIn)}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthContext.Provider>,
    );

    await user.click(screen.getByRole('radio', { name: '教師端登入' }));
    await fillEmailBridgeCredentials(user);
    await user.click(screen.getByRole('button', { name: '登入' }));

    expect(
      await screen.findByRole('heading', { name: '管理主控台' }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe('/admin');
  });

  it.each([
    ['protocol-relative', '//malicious.example'],
    ['backslash-normalized', '/\\malicious.example'],
    ['control-character', '/app\u0000/malicious'],
  ])(
    'falls back to /app when the preserved pathname is %s',
    async (_caseName, unsafePathname) => {
      const user = userEvent.setup();
      const router = createMemoryRouter(
        [
          { element: <LoginPage />, path: '/login' },
          { element: <h1>學習大廳</h1>, path: '/app' },
        ],
        {
          initialEntries: [
            {
              pathname: '/login',
              state: {
                from: {
                  hash: '#stolen',
                  pathname: unsafePathname,
                  search: '?token=secret',
                },
              },
            },
          ],
        },
      );
      render(
        <AuthContext.Provider value={createAuthValue()}>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </AuthContext.Provider>,
      );

      await fillEmailBridgeCredentials(user);
      await user.click(screen.getByRole('button', { name: '登入' }));

      expect(
        await screen.findByRole('heading', { name: '學習大廳' }),
      ).toBeVisible();
      expect(router.state.location.pathname).toBe('/app');
      expect(router.state.location.search).toBe('');
      expect(router.state.location.hash).toBe('');
    },
  );

  // UAT 0727 #5：即使帶著 /join 深連結意圖，登入後仍固定進學習大廳
  // （加入碼可在「我的班級」重新輸入）。
  it('lands on /app even when a join intent was preserved in history state', async () => {
    const user = userEvent.setup();
    const router = createMemoryRouter(
      [
        { element: <LoginPage />, path: '/login' },
        { element: <h1>學習大廳</h1>, path: '/app' },
      ],
      {
        initialEntries: [
          {
            pathname: '/login',
            state: {
              from: {
                hash: '',
                pathname: '/join/ABCD-1234-EF56-7890',
                search: '',
              },
            },
          },
        ],
      },
    );
    render(
      <AuthContext.Provider value={createAuthValue()}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthContext.Provider>,
    );
    await fillEmailBridgeCredentials(user);
    await user.click(screen.getByRole('button', { name: '登入' }));
    expect(
      await screen.findByRole('heading', { name: '學習大廳' }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe('/app');
    expect(router.state.location.state).toBeNull();
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('renders the adventurers guild identity on the login desk', () => {
    renderLoginPage(createAuthValue());
    expect(screen.getByText('冒險者公會')).toBeInTheDocument();
    expect(
      document.querySelector('.auth-portal-brand__mark img'),
    ).toHaveAttribute('src', '/colorplay-grimoire-pixel.png');
  });
});

it('shows the ggame auth portal branding', () => {
  renderLoginPage(createAuthValue());
  expect(screen.getByText('冒險者公會')).toBeInTheDocument();
  expect(screen.getByText('歡迎回來，冒險者。')).toBeInTheDocument();
});

it('switches the ggame portal tone and teacher note with the tabs', async () => {
  renderLoginPage(createAuthValue());
  const portalSection = document.querySelector('.auth-portal');
  expect(portalSection).not.toBeNull();
  expect(portalSection).toHaveAttribute('data-portal', 'student');
  expect(screen.queryByText(/教師帳號由開發後台建立。/u)).toBeNull();

  await userEvent.click(screen.getByRole('radio', { name: '教師端登入' }));
  expect(portalSection).toHaveAttribute('data-portal', 'teacher');
  expect(screen.getByText(/教師帳號由開發後台建立。/u)).toBeInTheDocument();
});

it('gives the teacher-portal submit button the purple teacher variant class', async () => {
  renderLoginPage(createAuthValue());
  const submit = screen.getByRole('button', { name: '登入' });
  expect(submit).toHaveClass('primary-action');
  expect(submit).not.toHaveClass('login-form__submit--teacher');

  await userEvent.click(screen.getByRole('radio', { name: '教師端登入' }));
  expect(screen.getByRole('button', { name: '登入' })).toHaveClass(
    'login-form__submit--teacher',
  );

  await userEvent.click(screen.getByRole('radio', { name: '學生帳號登入' }));
  expect(screen.getByRole('button', { name: '登入' })).not.toHaveClass(
    'login-form__submit--teacher',
  );
});

it('uses the pixel action typeface for both login button states', async () => {
  let resolveSignIn!: () => void;
  const signIn = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        resolveSignIn = resolve;
      }),
  );
  const user = userEvent.setup();
  renderLoginPage(createAuthValue(signIn));
  const submit = screen.getByRole('button', { name: '登入' });

  expect(submit).toHaveClass('login-form__submit--pixel');
  await fillEmailBridgeCredentials(user);
  await user.click(submit);
  expect(screen.getByRole('button', { name: '登入中…' })).toHaveClass(
    'login-form__submit--pixel',
  );

  resolveSignIn();
});

it('offers register and forgot-password entries on the student portal only', async () => {
  renderLoginPage(createAuthValue());
  expect(screen.getByRole('link', { name: '註冊帳號' })).toHaveAttribute(
    'href',
    '/register',
  );
  expect(screen.getByRole('link', { name: '忘記密碼' })).toHaveAttribute(
    'href',
    '/forgot-password',
  );

  await userEvent.click(screen.getByRole('radio', { name: '教師端登入' }));
  expect(screen.queryByRole('link', { name: '註冊帳號' })).toBeNull();
  expect(screen.getByRole('link', { name: '忘記密碼' })).toBeVisible();
});
