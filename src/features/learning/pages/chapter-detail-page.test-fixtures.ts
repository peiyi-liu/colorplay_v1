// Test-only fixtures for chapter-detail-page 相關測試。禁止被任何 production route 檔案 import。
import type { StudentChapterMapEntry } from '../api/chapter-map';
import type {
  ChapterReviewSection,
  LearningProgressRow,
  ReviewCardView,
  ReviewCompletionRow,
} from '../api/learning-repository';

// DEV/TEST-ONLY 長文，用來證明 06-v2 書頁能承載真實複習卡常見的多段內容；
// production 一律使用 repository 回傳的 Google Sheet／DB 內容。
const REVIEW_READER_LONG_CONTENT = `# 色彩三要素

1. **色相（Hue）**：色彩的名稱，也是辨認不同顏色最直接的線索。
   - 先找出色相環上的位置。
   - 再比較鄰近或對比關係。
2. **明度（Value）**：描述色彩的深淺與亮暗；重要資訊需要足夠的明度差。
3. **彩度（Saturation）**：表示色彩的鮮豔或灰濁程度，用來建立主次與控制注意力。
4. **三要素的關係**：任何具體顏色都能同時用色相、明度和彩度描述。
5. **觀察練習**：找一張熟悉的海報，依序記錄主要色相、最亮與最暗的位置，以及彩度最高的焦點。

### （三）彩度

彩度（Chroma，簡稱C）定義：色彩的鮮豔度（Saturation）、純粹度、==飽和度==或==純色量==。無彩色中的==黑、灰、白色就只有明度，而沒有彩度==概念。

彩度最高、最鮮艷的色彩稱為：純色（Pure Color）。

> 判讀時要分開比較三個屬性，避免把色相、明度和彩度混為一談。

| 要素 | 回答的問題 | 設計用途 |
| --- | --- | --- |
| 色相 | 是什麼顏色 | 建立色彩關係 |
| 明度 | 有多亮或多暗 | 確保資訊清楚 |
| 彩度 | 有多鮮豔或灰濁 | 控制氣氛與焦點 |

> 延伸閱讀：觀察色彩時，先記錄主要色相與它在色相環上的位置。
> 再比較畫面中最亮與最暗的區域，確認資訊是否有足夠對比。
> 接著標出彩度最高的焦點，觀察視線是否依照設計順序移動。
> 如果降低焦點彩度，閱讀順序可能變得平緩，主次也可能不再明確。
> 如果縮小明度差，即使色相不同，文字與背景仍可能難以辨識。
> 暖色常讓人聯想到陽光、火焰與活力，但感受仍會受到面積影響。
> 冷色常讓人聯想到天空、水與寧靜，也會因周圍色彩而改變。
> 相鄰色相通常產生柔和、連續的感受，適合建立穩定的視覺節奏。
> 相對色相容易形成明顯對比，使用時要同時控制面積與明度。
> 高彩度顏色醒目而有張力，適合少量使用在關鍵資訊或互動焦點。
> 低彩度顏色沉穩而柔和，可用來支撐背景與次要資訊。
> 降低彩度不等於降低明度，兩者必須分開觀察與記錄。
> 灰濁的淺色與灰濁的深色都可能存在，不能只用鮮豔程度判斷亮暗。
> 設計配色時可先決定主要色相，再以明度確保閱讀清楚。
> 最後用彩度控制氣氛與焦點，並回頭檢查整體層次是否一致。
> 完成記錄後，再用去色畫面檢查明度關係，避免只依賴色彩名稱。

==重點整理==：三者互相影響，共同構成我們實際看到的色彩樣貌。`;

const chapterEntryCard = (
  cardId: string,
  groupLabel: string,
  sortOrder: number,
): ReviewCardView => ({
  cardId,
  content:
    groupLabel === '色彩三要素'
      ? REVIEW_READER_LONG_CONTENT
      : `${groupLabel}的複習內容`,
  groupLabel,
  media:
    groupLabel === '色彩三要素'
      ? [
          {
            altText: '十二色相環示意圖',
            assetPath: '/media/review/color-wheel.svg',
          },
        ]
      : [],
  requiresRecompletion: false,
  sortOrder,
  title: groupLabel,
  version: 1,
});

export const chapterEntrySectionsFixture =
  (): readonly ChapterReviewSection[] => [
    {
      sectionId: 'cd732278-0bfe-1293-19e1-338db3fe6a3c',
      quizTemplateId: '26000000-0000-0000-0000-000000003101',
      challengeReview: { completed: 1, required: 10, canStart: false },
      sortOrder: 1,
      stableCode: 'sheet-3-1',
      subtopics: [
        {
          cards: [
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000001',
              '色彩的分類',
              1,
            ),
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000002',
              '色彩三要素',
              2,
            ),
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000003',
              '色名的表示',
              3,
            ),
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000004',
              '有彩色與無彩色',
              4,
            ),
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000005',
              '色相的辨識',
              5,
            ),
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000006',
              '明度的變化',
              6,
            ),
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000007',
              '彩度的變化',
              7,
            ),
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000008',
              '色彩三要素的關係',
              8,
            ),
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000009',
              '系統色名',
              9,
            ),
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000010',
              '慣用色名',
              10,
            ),
          ],
          sortOrder: 1,
          stableCode: 'sheet-3-1-all',
          subtopicId: 'f929cde5-c294-46ce-5faf-c866b3cb9583',
          title: '3-1 色彩三要素與色名的表示',
        },
      ],
      title: '3-1 色彩三要素與色名的表示',
    },
    {
      sectionId: 'cd9d5a87-3540-50ef-e85b-052ea5aac03c',
      quizTemplateId: '26000000-0000-0000-0000-000000003201',
      sortOrder: 2,
      stableCode: 'sheet-3-2',
      subtopics: [
        {
          cards: [
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000011',
              '色彩體系的基本結構',
              1,
            ),
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000012',
              '色彩體系的分類',
              2,
            ),
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000013',
              '常用的色彩體系',
              3,
            ),
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000014',
              '色彩體系的座標',
              4,
            ),
            chapterEntryCard(
              '25500000-0000-0000-0000-000000000015',
              '色彩體系的應用',
              5,
            ),
          ],
          sortOrder: 1,
          stableCode: 'sheet-3-2-all',
          subtopicId: '036f87e5-edc3-6500-604b-76fef106db70',
          title: '3-2 色彩體系',
        },
      ],
      title: '3-2 色彩體系',
    },
  ];

export const chapterMapEntryFixture = (
  overrides: Partial<StudentChapterMapEntry> = {},
): StudentChapterMapEntry => ({
  accessState: 'available',
  blockers: [],
  chapterId: '21000000-0000-0000-0000-000000000003',
  description: '色彩體系與應用',
  mastery: 59.5,
  progressStatus: 'learning',
  reviewCompleted: 1,
  reviewTotal: 15,
  sortOrder: 3,
  stableCode: 'chapter-3',
  templateId: '26000000-0000-0000-0000-000000000003',
  templateQuestionCount: 10,
  title: '色彩體系與應用',
  ...overrides,
});

export const chapterReviewSectionsFixture = (
  overrides: Partial<ChapterReviewSection>[] = [],
): readonly ChapterReviewSection[] => {
  const base: ChapterReviewSection = {
    sectionId: 'cd732278-0bfe-1293-19e1-338db3fe6a3c',
    quizTemplateId: '26000000-0000-0000-0000-000000003101',
    challengeReview: { completed: 1, required: 2, canStart: false },
    sortOrder: 1,
    stableCode: 'sheet-3-1',
    subtopics: [
      {
        cards: [
          {
            cardId: '25500000-0000-0000-0000-000000000001',
            content: '第一行\n\n第二行',
            groupLabel: '色彩的分類',
            media: [],
            requiresRecompletion: false,
            sortOrder: 1,
            title: '有彩色與無彩色',
            version: 1,
          },
        ],
        sortOrder: 1,
        stableCode: 'sheet-3-1-all',
        subtopicId: 'f929cde5-c294-46ce-5faf-c866b3cb9583',
        title: '3-1 色彩三要素與色名的表示',
      },
    ],
    title: '3-1 色彩三要素與色名的表示',
  };
  return overrides.length > 0
    ? overrides.map((partial) => ({ ...base, ...partial }))
    : [base];
};

export const learningProgressRowsFixture = (
  overrides: Partial<LearningProgressRow>[] = [],
): readonly LearningProgressRow[] => {
  const chapterRow: LearningProgressRow = {
    accuracy: 95.7,
    chapterId: '21000000-0000-0000-0000-000000000003',
    coverage: 62.2,
    mastery: 59.5,
    reviewCompleted: 1,
    reviewTotal: 3,
    rulesVersion: '2026-07-progress-1',
    scope: 'chapter',
    status: 'learning',
    subtopicId: null,
  };
  const subtopicRow: LearningProgressRow = {
    accuracy: 66.7,
    chapterId: '21000000-0000-0000-0000-000000000003',
    coverage: 23.1,
    mastery: 15.4,
    reviewCompleted: 1,
    reviewTotal: 3,
    rulesVersion: '2026-07-progress-1',
    scope: 'subtopic',
    status: 'learning',
    subtopicId: 'f929cde5-c294-46ce-5faf-c866b3cb9583',
  };
  const base = [chapterRow, subtopicRow];
  const pairAt = (index: number): LearningProgressRow => {
    const row = base[index % 2];
    if (!row)
      throw new Error('learningProgressRowsFixture: index out of range');
    return row;
  };
  return overrides.length > 0
    ? overrides.map((partial, index) => ({ ...pairAt(index), ...partial }))
    : base;
};

export const reviewCompletionsFixture = (): readonly ReviewCompletionRow[] => [
  { cardVersion: 1, reviewCardId: '25500000-0000-0000-0000-000000000001' },
];
