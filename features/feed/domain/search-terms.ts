/**
 * 検索語(?q=)を空白区切りの語に分ける。記事はすべての語を(いずれかの対象列に)含むものに絞る(AND)。
 * 以前は検索語全体を 1 つの部分一致として扱っていたため、「LLM 検索」のように語を並べると、
 * 両方の語を含む記事(「LLM を使った社内検索…」)でも語の間の空白ごと一致せず 0 件になっていた。
 *
 * 呼び出し側(listFeed)が NFKC 正規化済みの語を渡す前提(全角スペース U+3000 は NFKC で半角になる)。
 * 大文字小文字だけ違う重複語は 1 つにまとめ、語数は MAX_SEARCH_TERMS で打ち切る
 * (語ごとに部分一致の条件が増えるため、手打ちの長い列挙で WHERE が膨らまないようにする)。
 * 一致箇所の強調・タグの並べ替え(web 層)も同じ分け方を使う。
 */
export const MAX_SEARCH_TERMS = 5;

export function splitSearchTerms(query: string | undefined): string[] {
  if (!query) return [];
  const seen = new Set<string>();
  const terms: string[] = [];
  for (const term of query.split(/\s+/u)) {
    if (!term) continue;
    const key = term.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    terms.push(term);
    if (terms.length === MAX_SEARCH_TERMS) break;
  }
  return terms;
}
