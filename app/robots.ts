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
 * プレビュー/開発デプロイは全拒否にして、本番ドメイン以外が検索結果に出るのを防ぐ。
 * 本番はトップ(/)と固定の案内ページ(/about /privacy /terms)だけを許可し、記事ページを含む
 * それ以外は拒否する(Vercel Hobby の無料枠を守るため)。sitemap は記事 URL を含むので載せない。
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
        // 検索流入はトップ(/)だけで十分(運営方針: サービスを広げる目的ではない)。記事ページ(/a/[id]、約4,000件)や
        // 検索・ソートなどのクエリ付き URL は、巡回されるたびにサーバー描画で Active CPU / Fast Origin Transfer を
        // 消費し Hobby 枠を圧迫するので、トップと固定の案内ページ以外は拒否する。
        // `/$` は「ちょうど /」だけを許可する(最長一致で Disallow: / より優先される)。
        allow: ['/$', '/about', '/privacy', '/terms'],
        disallow: '/',
        crawlDelay: CRAWL_DELAY_SECONDS,
      },
      {
        // 2026-11 に SERankingBacklinksBot が / を 1 日 9,000 回前後叩き、Vercel Hobby の
        // Fluid Active CPU 枠を使い切ってチームが停止した。同種のクローラーもまとめて拒否する。
        userAgent: LOW_VALUE_CRAWLERS,
        disallow: '/',
      },
    ],
    host: baseUrl,
  };
}
