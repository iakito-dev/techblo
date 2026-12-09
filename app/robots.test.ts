import { afterEach, describe, expect, test, vi } from 'vitest';
import robots from './robots';

afterEach(() => {
  vi.unstubAllEnvs();
});

function allRules() {
  const rules = robots().rules;
  return Array.isArray(rules) ? rules : [rules];
}

function generalRule() {
  return allRules().find((rule) => rule.userAgent === '*');
}

function asList(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

describe('robots', () => {
  test('プレビュー・開発ではすべてのクロールを拒否する', () => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    vi.stubEnv('NODE_ENV', 'development');
    expect(asList(generalRule()?.disallow)).toEqual(['/']);
    expect(asList(generalRule()?.allow)).toEqual([]);
  });

  // 検索流入はトップだけ。記事ページは巡回のたびにサーバー描画が走り Hobby 枠を使うため拒否する
  test('本番ではトップと案内ページだけを許可し、それ以外は拒否する', () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    const rule = generalRule();
    expect(asList(rule?.disallow)).toEqual(['/']);
    expect(asList(rule?.allow)).toEqual(['/$', '/about', '/privacy', '/terms']);
  });

  test('本番では記事ページを許可リストに含めない', () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    const allow = asList(generalRule()?.allow);
    expect(allow.some((path) => path.startsWith('/a/'))).toBe(false);
  });

  test('本番では一般クローラーに巡回間隔を指定する', () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    expect(generalRule()?.crawlDelay).toBeGreaterThan(0);
  });

  test('本番では SEO・被リンク収集系クローラーを全面拒否する', () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    const blocked = allRules().find((rule) => Array.isArray(rule.userAgent));
    expect(blocked?.userAgent).toEqual(
      expect.arrayContaining(['SERankingBacklinksBot', 'AhrefsBot', 'SemrushBot']),
    );
    expect(blocked?.disallow).toBe('/');
  });

  test('本番では sitemap を載せない', () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    expect(robots().sitemap).toBeUndefined();
  });
});
