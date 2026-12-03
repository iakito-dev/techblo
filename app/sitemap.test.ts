import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const getSitemapArticles = vi.fn();
vi.mock('@/features/feed/web/queries', () => ({
  getSitemapArticles: (limit: number) => getSitemapArticles(limit),
}));

import sitemap from './sitemap';

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://techblo.test/');
  getSitemapArticles.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('sitemap', () => {
  test('公開ページと記事ページを絶対 URL(末尾スラッシュなしのベース)で並べる', async () => {
    const updatedAt = new Date('2026-11-30T00:00:00Z');
    getSitemapArticles.mockResolvedValue([{ id: 'abc', updatedAt }]);

    const entries = await sitemap();

    expect(entries.map((e) => e.url)).toEqual([
      'https://techblo.test/',
      'https://techblo.test/lp',
      'https://techblo.test/tags',
      'https://techblo.test/about',
      'https://techblo.test/privacy',
      'https://techblo.test/terms',
      'https://techblo.test/a/abc',
    ]);
    expect(entries.at(-1)).toMatchObject({ lastModified: updatedAt });
  });

  // robots.ts でクロールを拒否しているページを sitemap に載せると、検索エンジンへの指示が食い違う
  test('認証・読者ごとのページは載せない', async () => {
    getSitemapArticles.mockResolvedValue([]);

    const urls = (await sitemap()).map((e) => e.url);

    for (const path of ['/login', '/signup', '/settings', '/bookmarks', '/favorites', '/history']) {
      expect(urls).not.toContain(`https://techblo.test${path}`);
    }
  });

  test('記事の取得件数に上限(Google の 1 ファイル 50,000 URL 未満)を渡す', async () => {
    getSitemapArticles.mockResolvedValue([]);

    await sitemap();

    expect(getSitemapArticles).toHaveBeenCalledWith(10_000);
  });

  test('記事が 0 件でも静的ページだけを返す', async () => {
    getSitemapArticles.mockResolvedValue([]);

    expect(await sitemap()).toHaveLength(6);
  });
});
