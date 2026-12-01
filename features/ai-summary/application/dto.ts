import type {
  ArticleCategory,
  ArticleSummary,
  ArticleSummaryBullet,
} from '../domain/article-summary';

/**
 * 表示 DTO。記事ページが必要とする形だけを持つ。
 * status='failed' の要約は UI に出さないため、DTO は status='ready' のものだけを表す。
 */
export type ArticleSummaryDto = {
  articleId: string;
  overview: string;
  bullets: ArticleSummaryBullet[];
  tags: string[];
  /**
   * 職能カテゴリ(ADR-0034)。記事ページの「このカテゴリの記事をもっと見る」に使う。
   * 分類は要約生成と非同期に埋まるため、未分類なら null。
   */
  category: ArticleCategory | null;
  model: string;
  generatedAt: Date;
};

export const toArticleSummaryDto = (s: ArticleSummary): ArticleSummaryDto => ({
  articleId: s.articleId,
  overview: s.overview,
  bullets: s.bullets,
  tags: s.tags,
  category: s.category,
  model: s.model,
  generatedAt: s.generatedAt,
});
