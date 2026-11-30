import { describe, expect, it } from 'vitest';
import manifest from './manifest';

describe('manifest', () => {
  const m = manifest();

  it('アイコン長押しの shortcuts に読み返しの入口とフィードの切り口を並べる', () => {
    expect(m.shortcuts?.map((s) => s.url)).toEqual([
      '/bookmarks',
      '/?read=unread',
      '/?sort=popular',
      '/favorites',
    ]);
  });

  it('shortcuts の遷移先はすべてアプリの scope 内の相対パス', () => {
    for (const s of m.shortcuts ?? []) {
      expect(s.url.startsWith(m.scope ?? '/')).toBe(true);
      expect(s.name.length).toBeGreaterThan(0);
    }
  });
});
