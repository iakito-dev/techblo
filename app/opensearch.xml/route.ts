import { buildOpenSearchXml } from '@/lib/opensearch';
import { resolveBaseUrl } from '@/lib/site-url';

/**
 * OpenSearch description(ブラウザのアドレスバー検索用)。ルートレイアウトの `<link rel="search">` から参照される。
 * 中身はデプロイ先のドメインだけで決まるので、ビルド時に静的生成される。
 */
export function GET(): Response {
  return new Response(buildOpenSearchXml(resolveBaseUrl()), {
    headers: {
      'Content-Type': 'application/opensearchdescription+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
