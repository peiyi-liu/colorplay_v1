import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import {
  createMemoryRouter,
  RouterProvider,
  type RouteObject,
} from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  QuizRepositoryError,
  type QuizAnswerResult,
  type QuizQuestion,
  type QuizRepository,
  type QuizSession,
} from '../api/quiz-repository';
import type { MistakeView } from '../../learning/api/learning-repository';
import {
  studentChapterMapKey,
  useStudentChapterMap,
} from '../../learning/hooks/use-chapter-map';
import { learningKeys } from '../../learning/hooks/use-learning';
import { economyQueryKey } from '../../rewards/hooks/use-economy-summary';
import { QuizSessionPage } from './quiz-session';

vi.mock('../../learning/hooks/use-chapter-map', async (importOriginal) => {
  const original =
    await importOriginal<
      typeof import('../../learning/hooks/use-chapter-map')
    >();
  return { ...original, useStudentChapterMap: vi.fn() };
});

const mockedChapterMap = vi.mocked(useStudentChapterMap);

const sessionId = '31000000-0000-0000-0000-000000000001';
const templateId = '26000000-0000-0000-0000-000000000003';

const question = (
  position: number,
  overrides: Partial<QuizQuestion> = {},
): QuizQuestion => ({
  answerStatus: null,
  correctOptionId: null,
  deadlineAt: '2099-07-14T12:00:20.000Z',
  explanation: null,
  options: [
    {
      id: `33000000-0000-0000-0000-${String(position * 2 - 1).padStart(12, '0')}`,
      key: 'A',
      sortOrder: 1,
      text: 'RGB',
    },
    {
      id: `33000000-0000-0000-0000-${String(position * 2).padStart(12, '0')}`,
      key: 'B',
      sortOrder: 2,
      text: 'CMYK',
    },
  ],
  position,
  prompt: `第 ${String(position)} 題`,
  scoreDelta: null,
  selectedOptionId: null,
  sessionQuestionId: `32000000-0000-0000-0000-${String(position).padStart(12, '0')}`,
  stableCode: `3-1-${String(position).padStart(2, '0')}`,
  startedAt: position === 1 ? '2099-07-14T12:00:00.000Z' : null,
  version: 1,
  ...overrides,
});

const session = (questions: QuizQuestion[]): QuizSession => ({
  answeredCount: questions.filter(({ answerStatus }) => answerStatus !== null)
    .length,
  challengeKind: 'section',
  chapterSortOrder: 3,
  chapterTitle: '色彩表示',
  completedAt: null,
  correctCount: questions.filter(
    ({ answerStatus }) => answerStatus === 'correct',
  ).length,
  gameRulesVersion: '2026-07-mvp-1',
  questionCount: questions.length,
  questions,
  sessionId,
  status: 'in_progress',
  templateId,
  tokensAwarded: 0,
  totalScore: questions.reduce(
    (total, item) => total + (item.scoreDelta ?? 0),
    0,
  ),
  rewardRatePercent: 100,
  sectionSortOrder: 1,
  sectionTitle: '3-1 色彩三要素與色名的表示',
  xpAwarded: 0,
});

const incorrectResult: QuizAnswerResult = {
  answerStatus: 'incorrect',
  correctOptionId: '33000000-0000-0000-0000-000000000001',
  correctOptionText: 'RGB',
  explanation: 'RGB 使用三色光。',
  responseMs: 6000,
  scoreDelta: 0,
  selectedOptionId: '33000000-0000-0000-0000-000000000002',
  totalScore: 0,
};

const staleOpenMistake: readonly MistakeView[] = [
  {
    correctOptionText: 'RGB',
    lastEventAt: '2099-07-14T11:00:00.000Z',
    mistakeId: '40000000-0000-0000-0000-000000000099',
    prompt: '合成的待補救錯題',
    stableCode: '3-1-99',
    status: 'open',
    subtopicId: '21000000-0000-0000-0000-000000000003',
    subtopicTitle: '色彩表示',
  },
];

function repositoryMock() {
  const abandonSession = vi.fn<QuizRepository['abandonSession']>();
  const activateNextQuestion = vi.fn<QuizRepository['activateNextQuestion']>();
  const createSession = vi.fn<QuizRepository['createSession']>();
  const finalizeSession = vi.fn<QuizRepository['finalizeSession']>();
  const getSession = vi.fn<QuizRepository['getSession']>();
  const submitAnswer = vi.fn<QuizRepository['submitAnswer']>();
  return {
    createSession,
    activateNextQuestion,
    finalizeSession,
    getSession,
    repository: {
      abandonSession,
      activateNextQuestion,
      createSession,
      finalizeSession,
      getLearningScope: () => Promise.resolve(null),
      getSession,
      submitAnswer,
    } satisfies QuizRepository,
    abandonSession,
    submitAnswer,
  };
}

function renderQuiz(
  repository: QuizRepository,
  initialEntry = `/app/quiz/${sessionId}`,
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const routes: RouteObject[] = [
    {
      path: '/app',
      element: <h1>學習地圖</h1>,
    },
    {
      path: '/app/quiz/:sessionId',
      element: <QuizSessionPage repository={repository} />,
    },
    {
      path: '/app/quiz/:sessionId/result',
      element: <h1>挑戰結果</h1>,
    },
  ];
  const router = createMemoryRouter(routes, { initialEntries: [initialEntry] });
  function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  }
  render(<RouterProvider router={router} />, { wrapper: Wrapper });
  return { client, router };
}

describe('QuizSessionPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockedChapterMap.mockReturnValue({
      data: {
        chapters: [
          {
            accessState: 'available',
            blockers: [],
            chapterId: '21000000-0000-0000-0000-000000000003',
            description: '色彩表示',
            mastery: null,
            progressStatus: 'not_started',
            reviewCompleted: 0,
            reviewTotal: 5,
            sortOrder: 3,
            stableCode: 'chapter-3',
            templateId,
            templateQuestionCount: 10,
            title: '色彩表示',
          },
        ],
        mode: 'sequential',
        rulesVersion: '2026-08-sequence-1',
      },
      isError: false,
      isPending: false,
      refetch: vi.fn(),
    } as never);
  });

  it('does not enable the chapter-map lookup for an existing session', () => {
    const mock = repositoryMock();
    mock.getSession.mockResolvedValue(session([question(1)]));

    renderQuiz(mock.repository);

    expect(mockedChapterMap).toHaveBeenCalledWith(undefined, false);
  });

  it('returns a locked direct template URL to the authoritative map panel', async () => {
    const mock = repositoryMock();
    mock.createSession.mockRejectedValue(
      new QuizRepositoryError('CHAPTER_LOCKED'),
    );
    mockedChapterMap.mockReturnValue({
      data: {
        chapters: [
          {
            accessState: 'locked',
            blockers: [],
            chapterId: '21000000-0000-0000-0000-000000000003',
            description: '色彩表示',
            mastery: null,
            progressStatus: 'not_started',
            reviewCompleted: 0,
            reviewTotal: 5,
            sortOrder: 3,
            stableCode: 'chapter-3',
            templateId,
            templateQuestionCount: 10,
            title: '色彩表示',
          },
        ],
        mode: 'sequential',
        rulesVersion: '2026-08-sequence-1',
      },
      isError: false,
      isPending: false,
      refetch: vi.fn(),
    } as never);
    const { router } = renderQuiz(
      mock.repository,
      `/app/quiz/new?template=${templateId}`,
    );

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/app');
    });
    expect(router.state.location.search).toBe(
      '?chapter=21000000-0000-0000-0000-000000000003&reason=locked',
    );
    expect(router.state.historyAction).toBe('REPLACE');
    expect(mock.createSession).toHaveBeenCalledTimes(1);
  });

  it('submits one answer, locks options during feedback, then advances with clean state', async () => {
    const mock = repositoryMock();
    const first = question(1);
    const second = question(2);
    const refreshed = session([
      {
        ...first,
        answerStatus: 'incorrect',
        correctOptionId: first.options[0]?.id ?? null,
        explanation: incorrectResult.explanation,
        scoreDelta: 0,
        selectedOptionId: first.options[1]?.id ?? null,
      },
      {
        ...second,
        deadlineAt: null,
        startedAt: null,
      },
    ]);
    const activated = session([
      refreshed.questions[0] ?? first,
      {
        ...second,
        deadlineAt: '2099-07-14T12:01:00.000Z',
        startedAt: '2099-07-14T12:00:40.000Z',
      },
    ]);
    mock.getSession.mockResolvedValueOnce(session([first, second]));
    mock.getSession.mockResolvedValueOnce(refreshed);
    mock.submitAnswer.mockResolvedValue(incorrectResult);
    mock.activateNextQuestion.mockResolvedValue(activated);
    renderQuiz(mock.repository);

    expect(await screen.findByText('第 1 題')).toBeVisible();
    const firstSpiritClass = document.querySelector(
      '.battle-stage .spirit-avatar',
    )?.className;
    await userEvent.click(screen.getByRole('radio', { name: 'CMYK' }));
    await userEvent.click(screen.getByRole('button', { name: '送出答案' }));

    expect(
      await screen.findByRole('heading', { name: '✕ 答錯了' }),
    ).toBeVisible();
    expect(mock.submitAnswer).toHaveBeenCalledWith(
      first.sessionQuestionId,
      first.options[1]?.id,
      expect.any(String),
    );
    for (const option of screen.getAllByRole('radio')) {
      expect(option).toBeDisabled();
    }
    expect(screen.queryByRole('button', { name: '送出答案' })).toBeNull();

    await userEvent.click(
      screen.getByRole('button', { name: '我理解了，下一題' }),
    );
    expect(mock.activateNextQuestion).toHaveBeenCalledWith(sessionId);
    expect(await screen.findByText('第 2 題')).toBeVisible();
    expect(
      document.querySelector('.battle-stage .spirit-avatar')?.className,
    ).not.toBe(firstSpiritClass);
    expect(screen.queryByText('RGB 使用三色光。')).toBeNull();
    expect(screen.getByRole('button', { name: '送出答案' })).toBeDisabled();
  });

  it('restores terminal feedback after refresh without starting the next timer', async () => {
    const mock = repositoryMock();
    const first = question(1, {
      answerStatus: 'incorrect',
      correctOptionId: '33000000-0000-0000-0000-000000000001',
      explanation: incorrectResult.explanation,
      scoreDelta: 0,
      selectedOptionId: '33000000-0000-0000-0000-000000000002',
    });
    const second = question(2, { deadlineAt: null, startedAt: null });
    mock.getSession.mockResolvedValue(session([first, second]));
    renderQuiz(mock.repository);

    expect(
      await screen.findByRole('heading', { name: '✕ 答錯了' }),
    ).toBeVisible();
    expect(screen.getByText('已作答')).toBeVisible();
    expect(screen.getByText(incorrectResult.explanation)).toBeVisible();
  });

  it('shows final feedback from authoritative answered rows before stored aggregates finalize', async () => {
    const mock = repositoryMock();
    const answered = question(1, {
      answerStatus: 'correct',
      correctOptionId: '33000000-0000-0000-0000-000000000001',
      explanation: 'RGB 使用三色光。',
      scoreDelta: 150,
      selectedOptionId: '33000000-0000-0000-0000-000000000001',
    });
    mock.getSession.mockResolvedValue({
      ...session([answered]),
      answeredCount: 0,
      correctCount: 0,
      totalScore: 0,
    });
    renderQuiz(mock.repository);

    expect(
      await screen.findByRole('heading', { name: '✓ 答對了' }),
    ).toBeVisible();
    expect(document.querySelector('.battle-stage')).toHaveAttribute(
      'data-enemy-health',
      'empty',
    );
    expect(
      screen.getByRole('button', { name: '結算並查看結果' }),
    ).toBeEnabled();
  });

  it('submits null when the server deadline is already elapsed', async () => {
    const mock = repositoryMock();
    const expired = question(1, {
      deadlineAt: '2020-07-14T12:00:00.000Z',
      startedAt: '2020-07-14T11:59:40.000Z',
    });
    const result: QuizAnswerResult = {
      ...incorrectResult,
      answerStatus: 'timeout',
      responseMs: 20_001,
      selectedOptionId: null,
    };
    mock.getSession.mockResolvedValueOnce(session([expired])).mockResolvedValue(
      session([
        {
          ...expired,
          answerStatus: 'timeout',
          correctOptionId: expired.options[0]?.id ?? null,
          explanation: incorrectResult.explanation,
          scoreDelta: 0,
          selectedOptionId: null,
        },
      ]),
    );
    mock.submitAnswer.mockResolvedValue(result);
    renderQuiz(mock.repository);

    await waitFor(() => {
      expect(mock.submitAnswer).toHaveBeenCalledWith(
        expired.sessionQuestionId,
        null,
        expect.any(String),
      );
    });
    expect(
      await screen.findByRole('heading', { name: '⌛ 作答逾時' }),
    ).toBeVisible();
  });

  it('reconciles a failed submit and retries with the original idempotency key', async () => {
    const mock = repositoryMock();
    const first = question(1);
    const answered = session([
      {
        ...first,
        answerStatus: 'incorrect',
        correctOptionId: first.options[0]?.id ?? null,
        explanation: incorrectResult.explanation,
        scoreDelta: 0,
        selectedOptionId: first.options[1]?.id ?? null,
      },
    ]);
    mock.getSession
      .mockResolvedValueOnce(session([first]))
      .mockResolvedValueOnce(session([first]))
      .mockResolvedValue(answered);
    mock.submitAnswer
      .mockRejectedValueOnce(new QuizRepositoryError('UNAVAILABLE'))
      .mockResolvedValueOnce(incorrectResult);
    renderQuiz(mock.repository);

    await userEvent.click(await screen.findByRole('radio', { name: 'CMYK' }));
    await userEvent.click(screen.getByRole('button', { name: '送出答案' }));
    expect(
      await screen.findByText('答題服務暫時無法使用，請稍後重試。'),
    ).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: '重試送出' }));

    expect(
      await screen.findByRole('heading', { name: '✕ 答錯了' }),
    ).toBeVisible();
    expect(mock.submitAnswer).toHaveBeenCalledTimes(2);
    expect(mock.submitAnswer.mock.calls[0]?.[2]).toBe(
      mock.submitAnswer.mock.calls[1]?.[2],
    );
  });

  it('creates a new idempotent session and replaces the temporary URL', async () => {
    const mock = repositoryMock();
    mock.createSession.mockResolvedValue(session([question(1)]));
    mock.getSession.mockResolvedValue(session([question(1)]));
    const { router } = renderQuiz(
      mock.repository,
      `/app/quiz/new?template=${templateId}`,
    );

    await waitFor(() => {
      expect(mock.createSession).toHaveBeenCalledOnce();
    });
    expect(mock.createSession).toHaveBeenCalledWith(
      templateId,
      expect.any(String),
    );
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/app/quiz/${sessionId}`);
    });
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('shows a failed session creation and retries with the original request id', async () => {
    const mock = repositoryMock();
    mock.createSession
      .mockRejectedValueOnce(new QuizRepositoryError('UNAVAILABLE'))
      .mockResolvedValueOnce(session([question(1)]));
    mock.getSession.mockResolvedValue(session([question(1)]));
    const { router } = renderQuiz(
      mock.repository,
      `/app/quiz/new?template=${templateId}`,
    );

    expect(
      await screen.findByRole('heading', { name: '無法建立挑戰' }),
    ).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: '重新嘗試' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/app/quiz/${sessionId}`);
    });
    expect(mock.createSession).toHaveBeenCalledTimes(2);
    expect(mock.createSession.mock.calls[0]?.[1]).toBe(
      mock.createSession.mock.calls[1]?.[1],
    );
  });

  it('invalidates every finalize-dependent cache, including stale mistakes, only after finalize succeeds and before navigating to the result', async () => {
    const mock = repositoryMock();
    const lastQuestion = question(1, {
      answerStatus: 'correct',
      correctOptionId: '33000000-0000-0000-0000-000000000001',
      explanation: 'RGB 使用三色光。',
      scoreDelta: 1_000,
      selectedOptionId: '33000000-0000-0000-0000-000000000001',
    });
    mock.getSession.mockResolvedValue(session([lastQuestion]));
    mock.finalizeSession.mockResolvedValue({
      answeredCount: 1,
      completedAt: '2099-07-14T12:01:00.000Z',
      correctCount: 1,
      gameRulesVersion: '2026-07-mvp-1',
      questionCount: 1,
      rewardRatePercent: 100,
      sessionId,
      status: 'completed',
      tokensAwarded: 250,
      totalScore: 1_000,
      xpAwarded: 750,
    });
    const { client, router } = renderQuiz(mock.repository);
    client.setQueryData(learningKeys.mistakes, staleOpenMistake);
    expect(client.getQueryState(learningKeys.mistakes)?.isInvalidated).toBe(
      false,
    );

    // 用真實 invalidateQueries 做 call-through，只在 mistakes 這個 key 上
    // 卡住 resolve，藉此能在「已 invalidate 但還沒 navigate」的中間狀態斷言。
    const realInvalidateQueries = client.invalidateQueries.bind(client);
    let releaseMistakesInvalidation: () => void = () => undefined;
    const mistakesInvalidationGate = new Promise<void>((resolve) => {
      releaseMistakesInvalidation = resolve;
    });
    const invalidateQueries = vi
      .spyOn(client, 'invalidateQueries')
      .mockImplementation(
        async (...args: Parameters<typeof client.invalidateQueries>) => {
          await realInvalidateQueries(...args);
          if (args[0]?.queryKey === learningKeys.mistakes) {
            await mistakesInvalidationGate;
          }
        },
      );

    await userEvent.click(
      await screen.findByRole('button', { name: '結算並查看結果' }),
    );

    await waitFor(() => {
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: learningKeys.mistakes,
      });
    });
    expect(client.getQueryState(learningKeys.mistakes)?.isInvalidated).toBe(
      true,
    );
    expect(router.state.location.pathname).toBe(`/app/quiz/${sessionId}`);

    releaseMistakesInvalidation();

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        `/app/quiz/${sessionId}/result`,
      );
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: economyQueryKey,
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: studentChapterMapKey,
    });
    for (const queryKey of [
      economyQueryKey,
      studentChapterMapKey,
      learningKeys.mistakes,
    ]) {
      const callOrder = invalidateQueries.mock.calls
        .map((call, index) =>
          call[0]?.queryKey === queryKey
            ? invalidateQueries.mock.invocationCallOrder[index]
            : undefined,
        )
        .find((order) => order !== undefined);
      expect(mock.finalizeSession.mock.invocationCallOrder[0]).toBeLessThan(
        callOrder ?? 0,
      );
    }
  });

  it('fails closed: a rejected finalize never marks the mistakes cache invalidated or navigates away', async () => {
    const mock = repositoryMock();
    const lastQuestion = question(1, {
      answerStatus: 'correct',
      correctOptionId: '33000000-0000-0000-0000-000000000001',
      explanation: 'RGB 使用三色光。',
      scoreDelta: 1_000,
      selectedOptionId: '33000000-0000-0000-0000-000000000001',
    });
    mock.getSession.mockResolvedValue(session([lastQuestion]));
    mock.finalizeSession.mockRejectedValue(
      new QuizRepositoryError('UNAVAILABLE'),
    );
    const { client, router } = renderQuiz(mock.repository);
    client.setQueryData(learningKeys.mistakes, staleOpenMistake);
    const invalidateQueries = vi.spyOn(client, 'invalidateQueries');

    await userEvent.click(
      await screen.findByRole('button', { name: '結算並查看結果' }),
    );

    expect(
      await screen.findByText('答題服務暫時無法使用，請稍後重試。'),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe(`/app/quiz/${sessionId}`);
    expect(client.getQueryState(learningKeys.mistakes)?.isInvalidated).toBe(
      false,
    );
    expect(invalidateQueries).not.toHaveBeenCalledWith({
      queryKey: learningKeys.mistakes,
    });
  });

  it('returns an already abandoned attempt to the learning lobby', async () => {
    const mock = repositoryMock();
    mock.getSession.mockResolvedValue({
      ...session([question(1)]),
      status: 'abandoned',
    });
    const { router } = renderQuiz(mock.repository);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/app');
    });
  });

  it('renders the battle night scene while preserving load-bearing strings', async () => {
    const mocks = repositoryMock();
    mocks.getSession.mockResolvedValue(session([question(1), question(2)]));
    renderQuiz(mocks.repository);

    const heading = await screen.findByRole('heading', {
      name: '第 3 章・色彩表示',
    });
    const runner = heading.closest('section');
    expect(runner).toHaveClass('quiz-runner', 'scene-night', 'battle-scene');
    expect(runner?.lastElementChild).toHaveClass('quiz-runner__question-dock');
    expect(
      runner?.lastElementChild?.querySelector('.question-card'),
    ).not.toBeNull();
    expect(screen.getByText('3-1・色彩三要素與色名的表示')).toBeVisible();
    expect(screen.queryByText('小精靈挑戰')).toBeNull();
    expect(screen.getByLabelText('挑戰進度').children).toHaveLength(3);
    expect(
      screen.getByText((_, el) => el?.textContent === '第 1 / 2 題'),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: '送出答案' })).toBeVisible();
  });

  it('labels a chapter-wide template as the chapter final challenge', async () => {
    const mocks = repositoryMock();
    mocks.getSession.mockResolvedValue({
      ...session([question(1)]),
      challengeKind: 'chapter',
      sectionSortOrder: null,
      sectionTitle: null,
    });
    renderQuiz(mocks.repository);

    expect(await screen.findByText('章節總挑戰')).toBeVisible();
    expect(screen.queryByText(/3-1・/u)).toBeNull();
  });

  it('keeps the verdict hidden while the strike is in flight (three-beat rule)', async () => {
    const mocks = repositoryMock();
    mocks.getSession.mockResolvedValue(session([question(1)]));
    let releaseSubmit: (value: QuizAnswerResult) => void = () => undefined;
    mocks.submitAnswer.mockImplementation(
      () =>
        new Promise<QuizAnswerResult>((resolve) => {
          releaseSubmit = resolve;
        }),
    );
    renderQuiz(mocks.repository);

    await userEvent.click(await screen.findByRole('radio', { name: 'CMYK' }));
    await userEvent.click(screen.getByRole('button', { name: '送出答案' }));

    await waitFor(() => {
      expect(document.querySelector('.battle-stage--attacking')).not.toBeNull();
    });
    expect(
      screen.queryByRole('heading', { name: /答對了|答錯了|作答逾時/u }),
    ).toBeNull();

    mocks.getSession.mockResolvedValue(
      session([
        question(1, {
          answerStatus: 'incorrect',
          correctOptionId: '33000000-0000-0000-0000-000000000001',
          explanation: 'RGB 使用三色光。',
          scoreDelta: 0,
          selectedOptionId: '33000000-0000-0000-0000-000000000002',
          startedAt: null,
        }),
      ]),
    );
    releaseSubmit(incorrectResult);

    expect(
      await screen.findByRole('heading', { name: '✕ 答錯了' }),
    ).toBeVisible();
    expect(document.querySelector('.battle-stage--miss')).not.toBeNull();
    expect(document.querySelector('.battle-stage--attacking')).toBeNull();
    expect(document.querySelector('.battle-stage')).toHaveAttribute(
      'data-enemy-health',
      'full',
    );
  });

  it('plays the enemy strike, not a player slash, on timeout', async () => {
    const mocks = repositoryMock();
    mocks.getSession.mockResolvedValue(
      session([
        question(1, {
          deadlineAt: '2020-01-01T00:00:10.000Z',
          startedAt: '2020-01-01T00:00:00.000Z',
        }),
      ]),
    );
    let releaseSubmit: (value: QuizAnswerResult) => void = () => undefined;
    mocks.submitAnswer.mockImplementation(
      () =>
        new Promise<QuizAnswerResult>((resolve) => {
          releaseSubmit = resolve;
        }),
    );
    renderQuiz(mocks.repository);

    await waitFor(() => {
      expect(mocks.submitAnswer).toHaveBeenCalledWith(
        '32000000-0000-0000-0000-000000000001',
        null,
        expect.any(String),
      );
    });
    expect(document.querySelector('.battle-stage--attacking')).toBeNull();

    mocks.getSession.mockResolvedValue(
      session([
        question(1, {
          answerStatus: 'timeout',
          correctOptionId: '33000000-0000-0000-0000-000000000001',
          deadlineAt: '2020-01-01T00:00:10.000Z',
          explanation: 'RGB 使用三色光。',
          scoreDelta: 0,
          selectedOptionId: null,
          startedAt: null,
        }),
      ]),
    );
    releaseSubmit({
      ...incorrectResult,
      answerStatus: 'timeout',
      selectedOptionId: null,
    });

    expect(
      await screen.findByRole('heading', { name: '⌛ 作答逾時' }),
    ).toBeVisible();
    expect(
      document.querySelector('.battle-stage--enemy-strike'),
    ).not.toBeNull();
  });
});
