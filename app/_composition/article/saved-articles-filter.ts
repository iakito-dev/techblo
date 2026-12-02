export type SavedSort = 'savedAt' | 'savedAtAsc' | 'publishedAtDesc' | 'publishedAtAsc';

/** 絞り込み・並び替えに必要な最小の形。ArticleCard と ArticleSummaryDto から組み立てる。 */
export type SavedFilterItem = {
  title: string;
  companyName: string;
  publishedAt: Date;
  overview?: string | null;
  tags?: readonly string[];
};

/** 全角/半角・大文字小文字の差を吸収する(NFKC は全角空白も半角空白へ畳む)。 */
export function normalizeQuery(text: string): string {
  return text.normalize('NFKC').toLowerCase();
}

/** 空白区切りの AND 語に分解する。空クエリは空配列。 */
export function toTerms(query: string): string[] {
  return normalizeQuery(query).split(/\s+/).filter(Boolean);
}

/**
 * 絞り込み語でフィード全体を検索する URL(`/?q=`)。空白だけなら null。
 * フィードの検索も空白区切りの語ごとの部分一致(AND)なので、同じ語で同じ意味の検索になる。
 * 語の正規化(NFKC など)はフィード側が行うので、入力のまま渡す(検索欄にもそのまま出る)。
 */
export function feedSearchHref(query: string): string | null {
  const q = query.trim();
  if (!q) return null;
  return `/?${new URLSearchParams({ q }).toString()}`;
}

export function matchesSavedQuery(item: SavedFilterItem, query: string): boolean {
  const terms = toTerms(query);
  if (terms.length === 0) return true;
  const haystack = normalizeQuery(
    [item.title, item.companyName, item.overview ?? '', ...(item.tags ?? [])].join('\n'),
  );
  return terms.every((term) => haystack.includes(term));
}

/**
 * 絞り込み → 並び替え。入力配列は変更しない。
 * 'savedAt' は入力順(= 保存した日の新しい順)をそのまま保ち、'savedAtAsc' はその逆順にする
 * (保存日時は持たず、入力順だけが保存した順の情報)。
 */
export function filterAndSortSaved<T>(
  items: readonly T[],
  toItem: (value: T) => SavedFilterItem,
  query: string,
  sort: SavedSort,
): T[] {
  const filtered = items.filter((v) => matchesSavedQuery(toItem(v), query));
  if (sort === 'savedAt') return filtered;
  if (sort === 'savedAtAsc') return filtered.reverse();
  const dir = sort === 'publishedAtDesc' ? -1 : 1;
  return filtered.sort(
    (a, b) => dir * (toItem(a).publishedAt.getTime() - toItem(b).publishedAt.getTime()),
  );
}
