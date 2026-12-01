import { describe, expect, it } from 'vitest';
import { MAX_SEARCH_TERMS, splitSearchTerms } from './search-terms';

describe('splitSearchTerms', () => {
  it('空白で語に分ける', () => {
    expect(splitSearchTerms('LLM 検索')).toEqual(['LLM', '検索']);
  });

  it('連続・前後の空白やタブ・改行は語にしない', () => {
    expect(splitSearchTerms('  React\t\tServer \n Components  ')).toEqual([
      'React',
      'Server',
      'Components',
    ]);
  });

  it('1 語ならそのまま 1 要素', () => {
    expect(splitSearchTerms('Kubernetes')).toEqual(['Kubernetes']);
  });

  it('空・未指定・空白のみは空配列', () => {
    expect(splitSearchTerms(undefined)).toEqual([]);
    expect(splitSearchTerms('')).toEqual([]);
    expect(splitSearchTerms('   ')).toEqual([]);
  });

  it('大文字小文字だけ違う重複語は先に出た表記で 1 つにまとめる', () => {
    expect(splitSearchTerms('React react REACT hooks')).toEqual(['React', 'hooks']);
  });

  it(`語数は ${MAX_SEARCH_TERMS} 語で打ち切る`, () => {
    expect(splitSearchTerms('a b c d e f g')).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
});
