import { afterEach, describe, expect, test, vi } from 'vitest';
import robots from './robots';

afterEach(() => {
  vi.unstubAllEnvs();
});

function disallowedForAll(): string[] {
  const rules = robots().rules;
  const list = Array.isArray(rules) ? rules : [rules];
  const all = list.find((rule) => rule.userAgent === '*');
  const disallow = all?.disallow ?? [];
  return Array.isArray(disallow) ? disallow : [disallow];
}

describe('robots', () => {
  test('プレビュー・開発ではすべてのクロールを拒否する', () => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    vi.stubEnv('NODE_ENV', 'development');
    expect(disallowedForAll()).toEqual(['/']);
  });

  // ページのメタで noindex にしている読者ごとの画面は、クロール自体も止める(サーバーの CPU を使わせない)
  test('本番では認証・読者ごとのページと内部 API を拒否する', () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    expect(disallowedForAll()).toEqual(
      expect.arrayContaining([
        '/api/',
        '/login',
        '/signup',
        '/settings',
        '/bookmarks',
        '/favorites',
        '/history',
      ]),
    );
  });

  // クエリ付きの URL はキャッシュが効かず毎回描画されるので、クロール対象から外す
  test('本番ではクエリ付きの URL を拒否する', () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    expect(disallowedForAll()).toContain('/*?');
  });

  test('本番では公開ページ(フィード・記事・タグ)を拒否しない', () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    const disallow = disallowedForAll();
    for (const path of ['/', '/a/', '/tags', '/about']) {
      expect(disallow).not.toContain(path);
    }
  });

  test('本番では SEO・被リンク収集系クローラーを全面拒否する', () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    const rules = robots().rules;
    const list = Array.isArray(rules) ? rules : [rules];
    const blocked = list.find((rule) => Array.isArray(rule.userAgent));
    expect(blocked?.userAgent).toEqual(
      expect.arrayContaining(['SERankingBacklinksBot', 'AhrefsBot', 'SemrushBot']),
    );
    expect(blocked?.disallow).toBe('/');
  });

  test('本番では一般クローラーに巡回間隔を指定する', () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    const rules = robots().rules;
    const list = Array.isArray(rules) ? rules : [rules];
    const all = list.find((rule) => rule.userAgent === '*');
    expect(all?.crawlDelay).toBeGreaterThan(0);
  });
});
