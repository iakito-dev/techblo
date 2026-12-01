import { describe, expect, test } from 'vitest';
import {
  feedSearchHref,
  filterAndSortSaved,
  matchesSavedQuery,
  normalizeQuery,
  type SavedFilterItem,
} from './saved-articles-filter';

const item = (over: Partial<SavedFilterItem> = {}): SavedFilterItem => ({
  title: 'Next.js 16 の PPR 入門',
  companyName: 'メルカリ',
  publishedAt: new Date('2026-01-01'),
  ...over,
});

describe('normalizeQuery', () => {
  test('全角英数を半角にし小文字化する', () => {
    expect(normalizeQuery('ＤｅＮＡ')).toBe('dena');
  });
});

describe('matchesSavedQuery', () => {
  test('空・空白のみは全件一致', () => {
    expect(matchesSavedQuery(item(), '')).toBe(true);
    expect(matchesSavedQuery(item(), '  　 ')).toBe(true);
  });

  test('タイトル・企業名・概要・タグを部分一致で探す', () => {
    const it = item({ overview: 'レンダリング戦略の解説', tags: ['React'] });
    expect(matchesSavedQuery(it, 'ppr')).toBe(true);
    expect(matchesSavedQuery(it, 'メルカ')).toBe(true);
    expect(matchesSavedQuery(it, 'レンダリング')).toBe(true);
    expect(matchesSavedQuery(it, 'react')).toBe(true);
    expect(matchesSavedQuery(it, 'Kubernetes')).toBe(false);
  });

  test('全角スペース・半角スペース区切りは AND', () => {
    expect(matchesSavedQuery(item(), 'ppr メルカリ')).toBe(true);
    expect(matchesSavedQuery(item(), 'ppr　メルカリ')).toBe(true);
    expect(matchesSavedQuery(item(), 'ppr ヤフー')).toBe(false);
  });

  test('全角英字でも一致する', () => {
    expect(matchesSavedQuery(item(), 'ＰＰＲ')).toBe(true);
  });
});

describe('filterAndSortSaved', () => {
  const list = [
    { id: 'a', ...item({ title: 'A', publishedAt: new Date('2026-02-01') }) },
    { id: 'b', ...item({ title: 'B', publishedAt: new Date('2026-03-01') }) },
    { id: 'c', ...item({ title: 'C', publishedAt: new Date('2026-01-01') }) },
  ];
  const ids = (xs: typeof list) => xs.map((x) => x.id);

  test('savedAt は入力順を保つ', () => {
    expect(ids(filterAndSortSaved(list, (x) => x, '', 'savedAt'))).toEqual(['a', 'b', 'c']);
  });

  test('savedAtAsc は入力順(保存した日の新しい順)の逆にする', () => {
    expect(ids(filterAndSortSaved(list, (x) => x, '', 'savedAtAsc'))).toEqual(['c', 'b', 'a']);
  });

  test('savedAtAsc でも絞り込みを先にかけ、入力配列は変更しない', () => {
    const copy = [...list];
    expect(ids(filterAndSortSaved(list, (x) => x, 'b', 'savedAtAsc'))).toEqual(['b']);
    expect(list).toEqual(copy);
  });

  test('公開日の降順・昇順', () => {
    expect(ids(filterAndSortSaved(list, (x) => x, '', 'publishedAtDesc'))).toEqual(['b', 'a', 'c']);
    expect(ids(filterAndSortSaved(list, (x) => x, '', 'publishedAtAsc'))).toEqual(['c', 'a', 'b']);
  });

  test('絞り込みと並び替えを併用し、入力配列は変更しない', () => {
    const copy = [...list];
    const out = filterAndSortSaved(list, (x) => x, 'a b', 'publishedAtAsc');
    expect(out).toEqual([]);
    expect(ids(filterAndSortSaved(list, (x) => x, 'b', 'publishedAtDesc'))).toEqual(['b']);
    expect(list).toEqual(copy);
  });
});

describe('feedSearchHref', () => {
  test('絞り込み語でフィードを検索する URL を返す(前後の空白は落とす)', () => {
    expect(feedSearchHref('  Rust 非同期 ')).toBe('/?q=Rust+%E9%9D%9E%E5%90%8C%E6%9C%9F');
  });

  test('記号はエンコードする', () => {
    expect(feedSearchHref('C++ & Go')).toBe('/?q=C%2B%2B+%26+Go');
  });

  test('空・空白だけなら null', () => {
    expect(feedSearchHref('')).toBeNull();
    expect(feedSearchHref('   ')).toBeNull();
  });
});
