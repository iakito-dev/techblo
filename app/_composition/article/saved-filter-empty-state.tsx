'use client';

import { Search } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { feedSearchHref } from './saved-articles-filter';

/**
 * 保存一覧(あとで読む・お気に入り)と閲覧履歴の絞り込みで 0 件のときの空状態。
 * 「絞り込みをクリア」に加えて、同じ語でフィード全体を検索する導線を出す。保存・既読した記事の中に
 * 無かった語は、まだ読んでいない記事を探したい場面が多いが、以前はクリアしか押せず、フィードへ移って
 * 同じ語を打ち直す必要があった。主導線はクリアのまま(一覧の中で探し直すのが元の目的のため)。
 */
export function SavedFilterEmptyState({ query, onClear }: { query: string; onClear: () => void }) {
  const searchHref = feedSearchHref(query);
  return (
    <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
      <div className="bg-bg-surface-2 text-fg-muted grid size-16 place-items-center rounded-xl">
        <Search className="size-8" />
      </div>
      <p className="text-fg-default mt-5 text-lg font-bold text-balance [word-break:auto-phrase]">
        一致する記事がありません
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button variant="primary" size="md" onClick={onClear}>
          絞り込みをクリア
        </Button>
        {searchHref && (
          <Button asChild variant="outline" size="md">
            <Link href={searchHref}>フィード全体で検索</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
