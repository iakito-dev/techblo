import type { MetadataRoute } from 'next';
import { isProductionDeployment, resolveBaseUrl } from '@/lib/site-url';

/**
 * 検索流入を生まない SEO・被リンク収集系クローラー。記事ページや OG 画像を大量に巡回すると
 * Vercel Hobby の Runtime Cache Reads / Active CPU の無料枠を消費するため、全面拒否する。
 */
const LOW_VALUE_CRAWLERS = [
  'SERankingBacklinksBot',
  'AhrefsBot',
  'SemrushBot',
  'MJ12bot',
  'DotBot',
  'DataForSeoBot',
  'BLEXBot',
  'PetalBot',
  'Bytespider',
];

/** 一般クローラーへの巡回間隔(秒)。Googlebot は無視するが、Bing など多くのクローラーは従う。 */
const CRAWL_DELAY_SECONDS = 10;

/**
 * robots.txt を生成する(App Router のファイル規約)。
 *
 * プレビュー/開発デプロイは全拒否にして、本番ドメイン以外が検索結果に出るのを防ぐ
 * (重複コンテンツ・誤クロール対策)。本番は公開ページのみ許可し、ユーザー固有・
 * 認証・API のパスはクロール対象から外す。
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = resolveBaseUrl();

  if (!isProductionDeployment()) {
    return { rules: [{ userAgent: '*', disallow: '/' }] };
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        crawlDelay: CRAWL_DELAY_SECONDS,
        // 認証・ユーザー固有ページ・内部 API はインデックスさせない(検索流入の価値がなく、
        // ?q= 等のパラメータ違いでクロール枠を浪費させない)。閲覧履歴(/history)も読者ごとのページで、
        // メタの noindex だけではクロール自体は止まらず、リクエスト時描画の CPU を使われる。
        disallow: [
          '/api/',
          '/login',
          '/signup',
          '/settings',
          '/bookmarks',
          '/favorites',
          '/history',
          // クエリ付き(?q= 検索 / ?sort= / ?company= / ?period= / ?tag= / ?page=)は canonical が / で
          // インデックス価値が無い一方、キャッシュが効かず毎回サーバーで描画される。クローラーに辿らせない。
          '/*?',
        ],
      },
      {
        // 2026-11 に SERankingBacklinksBot が / を 1 日 9,000 回前後叩き、Vercel Hobby の
        // Fluid Active CPU 枠を使い切ってチームが停止した。同種のクローラーもまとめて拒否する。
        userAgent: LOW_VALUE_CRAWLERS,
        disallow: '/',
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
