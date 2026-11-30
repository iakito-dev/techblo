import { describe, expect, it } from 'vitest';
import { buildOpenSearchXml, OPENSEARCH_TITLE } from './opensearch';

const BASE = 'https://techblo.dev';

describe('buildOpenSearchXml', () => {
  const xml = buildOpenSearchXml(BASE);

  it('フィード検索(?q=)を検索語のテンプレートとして公開する', () => {
    expect(xml).toContain(
      `<Url type="text/html" method="get" template="${BASE}/?q={searchTerms}"/>`,
    );
  });

  it('OpenSearch 1.1 の名前空間と UTF-8 の入力エンコーディングを宣言する', () => {
    expect(xml).toContain('xmlns="http://a9.com/-/spec/opensearch/1.1/"');
    expect(xml).toContain('<InputEncoding>UTF-8</InputEncoding>');
  });

  it('ShortName は仕様の上限(16 文字)に収める', () => {
    expect(xml).toContain(`<ShortName>${OPENSEARCH_TITLE}</ShortName>`);
    expect(OPENSEARCH_TITLE.length).toBeLessThanOrEqual(16);
  });

  it('アイコンと検索フォームはサイトの絶対 URL で指す', () => {
    expect(xml).toContain(`>${BASE}/favicon.ico</Image>`);
    expect(xml).toContain(`<moz:SearchForm>${BASE}/</moz:SearchForm>`);
  });
});
