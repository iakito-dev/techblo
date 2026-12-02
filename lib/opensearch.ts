import { escapeXml } from '@/lib/rss/build-feed-xml';

/** OpenSearch description の配信パス。ルートレイアウトの `<link rel="search">` と揃える。 */
export const OPENSEARCH_PATH = '/opensearch.xml';

/** ブラウザの検索エンジン一覧に出る名前(Firefox の「検索エンジンを追加」・Chrome のサイト検索)。 */
export const OPENSEARCH_TITLE = 'テクブロ';

/**
 * OpenSearch description document(https://github.com/dewitt/opensearch)を組み立てる。
 *
 * これを `<link rel="search">` で公開すると、ブラウザがテクブロを検索エンジンとして認識し、
 * アドレスバーからフィード検索(`/?q=`。ADR-0022)を直接引ける(Chrome はサイト検索に自動登録、
 * Firefox は「検索エンジンを追加」に出る)。JSON-LD の SearchAction(lib/seo.ts)と同じ URL テンプレート。
 * ShortName は仕様上 16 文字以内、Description は 1024 文字以内。
 */
export function buildOpenSearchXml(baseUrl: string): string {
  const searchUrl = `${baseUrl}/?q={searchTerms}`;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/" xmlns:moz="http://www.mozilla.org/2006/browser/search/">',
    `  <ShortName>${escapeXml(OPENSEARCH_TITLE)}</ShortName>`,
    '  <Description>企業テックブログの記事をタイトル・企業名・タグで検索</Description>',
    '  <InputEncoding>UTF-8</InputEncoding>',
    '  <Language>ja</Language>',
    `  <Image width="16" height="16" type="image/x-icon">${escapeXml(`${baseUrl}/favicon.ico`)}</Image>`,
    `  <Url type="text/html" method="get" template="${escapeXml(searchUrl)}"/>`,
    `  <moz:SearchForm>${escapeXml(`${baseUrl}/`)}</moz:SearchForm>`,
    '</OpenSearchDescription>',
    '',
  ].join('\n');
}
