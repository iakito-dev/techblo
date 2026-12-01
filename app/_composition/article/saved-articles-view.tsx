'use client';

import { Bookmark, Heart, Search } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import type { ArticleSummaryDto } from '@/features/ai-summary/application/dto';
import { setBookmarkAction } from '@/features/bookmarks/web/actions';
import { setFavoriteAction } from '@/features/favorites/web/actions';
import type { ArticleCard as ArticleCardType } from '@/features/feed/application/dto';
import { ArticleCard } from '@/features/feed/web/components/article-card';
import { FEED_GAP_CLASS } from '@/features/feed/web/feed-grid-classes';
import { ActionButtons } from './article-actions';
import { SavedSearchInput, SavedSortDropdown } from './saved-articles-controls';
import { filterAndSortSaved, type SavedSort } from './saved-articles-filter';
import { trackSaveChange } from './track-save';
import { type GuestSaveKind, setGuestSave, useGuestSaves } from './use-guest-saves';

type SavedKind = Exclude<GuestSaveKind, 'read'>;

const KIND_CONFIG = {
  bookmark: {
    Icon: Bookmark,
    title: 'あとで読む',
    emptyTitle: 'あとで読む記事がまだありません',
    emptyHint: '気になる記事を保存するとここに表示されます',
    unsavedMessage: 'あとで読むから削除しました',
  },
  favorite: {
    Icon: Heart,
    title: 'お気に入り',
    emptyTitle: 'お気に入りがまだありません',
    emptyHint: 'お気に入りした記事がここに表示されます',
    unsavedMessage: 'お気に入りを解除しました',
  },
} satisfies Record<SavedKind, unknown>;

/** フェードアウト時間(ms)。wrapper の duration-300 と合わせる。 */
const LEAVE_DURATION = 300;
const UNDO_DURATION = 5000;

/**
 * 保存記事(ブックマーク/お気に入り)の一覧。ログイン/ゲスト共用のクライアントビュー。
 *
 * - 解除 Undo: ページ種別の解除はカードを即削除せずフェードアウト + トーストの「元に戻す」で
 *   元の位置に復元できる(誤タップによる保存消失の防止)。サーバーへは解除を即送り、Undo は
 *   再保存を送る(どちらも冪等)。一覧は初期 props で固定し、revalidate による並び替えを受けない。
 * - 絞り込み・並び替え: 保存済みの全件を props で受けており(ページングなし)、全件が対象。
 *   保存した順(props 順 = 新しい順)/ 公開日の新しい順・古い順。状態は component state のみ。
 * - 記事の props はサーバー(またはゲストの localStorage 解決)から受け、状態はここで持つ。
 */
export function SavedArticlesView({
  kind,
  articles,
  bookmarkedIds,
  favoritedIds,
  summaries = {},
  isGuest = false,
}: {
  kind: SavedKind;
  articles: ArticleCardType[];
  bookmarkedIds: string[];
  favoritedIds: string[];
  /** 記事 ID をキーにした AI要約。カードの AIタグに使う(無い記事はキー無し)。 */
  summaries?: Record<string, ArticleSummaryDto>;
  isGuest?: boolean;
}) {
  const { Icon, title, emptyTitle, emptyHint, unsavedMessage } = KIND_CONFIG[kind];
  // 解除の revalidate で props が更新されてもカードを保持する(Undo で元の位置に復元するため、
  // 一覧は初回マウント時点で固定。離脱→再訪時にサーバーの最新状態へ揃う)。
  const [stableArticles] = useState(articles);
  const [sort, setSort] = useState<SavedSort>('savedAt');
  const [query, setQuery] = useState('');
  // ページ種別を解除した記事(フェード中 → hidden)。Undo で両方から外して復元する。
  const [unsavedIds, setUnsavedIds] = useState<ReadonlySet<string>>(new Set());
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(new Set());
  const hideTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const visibleCount = stableArticles.filter((a) => !unsavedIds.has(a.id)).length;
  const sorted = filterAndSortSaved(
    stableArticles,
    (a) => ({
      title: a.title,
      companyName: a.company.name,
      publishedAt: new Date(a.publishedAt),
      overview: summaries[a.id]?.overview,
      tags: summaries[a.id]?.tags,
    }),
    query,
    sort,
  );
  // 解除フェード中のカードは描画には残すが件数には含めない
  const matchedCount = sorted.filter((a) => !unsavedIds.has(a.id)).length;
  const isFiltering = query.trim() !== '';
  const showControls = visibleCount > 1 || query !== '';

  function persistPageSaved(articleId: string, next: boolean) {
    if (isGuest) {
      // hook の toggle は古い closure から呼ばれると逆向きに反転するため、純関数で明示的に設定する
      setGuestSave(kind, articleId, next);
      trackSaveChange(kind, articleId, next, true);
      return;
    }
    const call =
      kind === 'bookmark'
        ? setBookmarkAction({ articleId, bookmarked: next })
        : setFavoriteAction({ articleId, favorited: next });
    void call.then((result) => {
      if (result.ok) {
        trackSaveChange(kind, articleId, next, false);
        return;
      }
      if (next) {
        toast.error('元に戻せませんでした');
        markUnsaved(articleId);
      } else {
        toast.error('解除に失敗しました');
        restore(articleId);
      }
    });
  }

  function markUnsaved(articleId: string) {
    setUnsavedIds((prev) => new Set(prev).add(articleId));
    // フェード完了後に display:none(グリッド詰め)へ移行する
    hideTimers.current.set(
      articleId,
      setTimeout(() => {
        setHiddenIds((prev) => new Set(prev).add(articleId));
        hideTimers.current.delete(articleId);
      }, LEAVE_DURATION),
    );
  }

  function restore(articleId: string) {
    const timer = hideTimers.current.get(articleId);
    if (timer) {
      clearTimeout(timer);
      hideTimers.current.delete(articleId);
    }
    setUnsavedIds((prev) => {
      const next = new Set(prev);
      next.delete(articleId);
      return next;
    });
    setHiddenIds((prev) => {
      const next = new Set(prev);
      next.delete(articleId);
      return next;
    });
  }

  function handleUnsave(articleId: string) {
    markUnsaved(articleId);
    persistPageSaved(articleId, false);
    toast(unsavedMessage, {
      duration: UNDO_DURATION,
      action: {
        label: '元に戻す',
        onClick: () => {
          restore(articleId);
          persistPageSaved(articleId, true);
        },
      },
    });
  }

  /**
   * あとで読むの一覧でお気に入りに追加したときの「昇格」導線(ADR-0006 のシナリオ B:
   * 読み終えた記事のうち良かったものをお気に入りへ移し、あとで読むからは外す)。
   * 自動では外さず、トーストの操作で選べるようにする(両方に残したい人もいるため)。
   * 外す操作は通常の解除と同じ Undo フローに乗せる。
   */
  function handlePromote(articleId: string) {
    toast.success('お気に入りに追加しました', {
      duration: UNDO_DURATION,
      action: { label: 'あとで読むから外す', onClick: () => handleUnsave(articleId) },
    });
  }

  const bookmarkedSet = new Set(bookmarkedIds);
  const favoritedSet = new Set(favoritedIds);

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon className="text-fg-muted size-5" />
          <h1 className="text-xl font-bold tracking-tight">{title}</h1>
        </div>
      </div>
      {showControls && <SavedSearchInput value={query} onChange={setQuery} />}
      {/* 0 件のときは下の空状態が同じことを伝えるので件数行(「0件」)は出さない */}
      {visibleCount > 0 && (
        <div
          className={`${showControls ? 'mt-3' : '-mt-2'} mb-5 flex items-center justify-between gap-3`}
        >
          <p className="text-fg-muted text-sm">
            {isFiltering ? `${matchedCount}件 / 全${visibleCount}件` : `${visibleCount}件`}
          </p>
          {showControls && <SavedSortDropdown sort={sort} onSelect={setSort} />}
        </div>
      )}

      {visibleCount === 0 ? (
        // 見た目はフィードの空状態(FeedEmptyState 等)とそろえる。以前はアイコン単体・小さな見出し・
        // 文字リンクで、同じ「まだ何もない」状態なのにタブを切り替えるたびに別の画面に見えていた。
        <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
          <div className="bg-bg-surface-2 text-fg-muted grid size-16 place-items-center rounded-xl">
            <Icon className="size-8" />
          </div>
          <p className="text-fg-default mt-5 text-lg font-bold text-balance [word-break:auto-phrase]">
            {emptyTitle}
          </p>
          <p className="text-fg-muted mt-2 max-w-xs text-sm leading-relaxed text-balance [word-break:auto-phrase]">
            {emptyHint}
          </p>
          <Button asChild variant="primary" size="md" className="mt-6">
            <Link href="/">フィードを見る</Link>
          </Button>
        </div>
      ) : matchedCount === 0 && isFiltering ? (
        <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
          <div className="bg-bg-surface-2 text-fg-muted grid size-16 place-items-center rounded-xl">
            <Search className="size-8" />
          </div>
          <p className="text-fg-default mt-5 text-lg font-bold text-balance [word-break:auto-phrase]">
            一致する記事がありません
          </p>
          <Button variant="primary" size="md" onClick={() => setQuery('')} className="mt-6">
            絞り込みをクリア
          </Button>
        </div>
      ) : (
        <>
          <div className={`feed-grid ${FEED_GAP_CLASS}`}>
            {sorted.map((article) => {
              if (hiddenIds.has(article.id)) return null;
              const leaving = unsavedIds.has(article.id);
              const summary = summaries[article.id];
              return (
                <div
                  key={article.id}
                  inert={leaving || undefined}
                  className={`transition-[opacity,transform] duration-300 ease-out ${
                    leaving ? 'scale-95 opacity-0' : ''
                  }`}
                >
                  <ArticleCard
                    article={article}
                    overview={summary?.overview ?? null}
                    tags={summary?.tags ?? []}
                    highlight={query}
                    actions={
                      <SavedCardActions
                        articleId={article.id}
                        kind={kind}
                        isGuest={isGuest}
                        otherInitial={
                          kind === 'bookmark'
                            ? favoritedSet.has(article.id)
                            : bookmarkedSet.has(article.id)
                        }
                        onUnsave={() => handleUnsave(article.id)}
                        onPromote={
                          kind === 'bookmark' ? () => handlePromote(article.id) : undefined
                        }
                      />
                    }
                  />
                </div>
              );
            })}
          </div>
          {/* 件数が少ないと左上に寄って空白が広がるため、控えめな補足で「これから増える」ことを示す(読ませる文なので fg-muted) */}
          {/* 中央寄せの 1〜2 行なので、既定の折り返しだとモバイル幅でリンクが「フィ / ードを見る →」と
              語の途中で割れていた。本文は文節単位で折り、リンクは 1 語として折り返さない。
              リンクは 14px の 1 行で 24px(WCAG 2.5.8)に届かないため、py + 同量の負マージンで当たり判定だけ広げる */}
          {visibleCount <= 2 && !isFiltering && (
            <p className="text-fg-muted mt-8 text-center text-sm text-balance [word-break:auto-phrase]">
              {emptyHint}。
              <Link
                href="/"
                className="text-accent -my-1 ml-1 inline-block py-1 whitespace-nowrap hover:underline"
              >
                フィードを見る →
              </Link>
            </p>
          )}
        </>
      )}
    </section>
  );
}

/**
 * 保存記事カードのアクション。ページ種別(例: /bookmarks のブックマーク)の解除は親の Undo フローに
 * 委譲し、もう一方の種別は ArticleActions と同じ楽観更新(ログイン)/ localStorage(ゲスト)で扱う。
 * ページ種別のボタンは一覧に表示されている間は常に「保存済み」(解除中カードはフェードで消える)。
 */
function SavedCardActions({
  articleId,
  kind,
  isGuest,
  otherInitial,
  onUnsave,
  onPromote,
}: {
  articleId: string;
  kind: SavedKind;
  isGuest: boolean;
  otherInitial: boolean;
  onUnsave: () => void;
  /** もう一方の種別(お気に入り)を追加したときに呼ぶ。あとで読むの一覧でだけ渡す。 */
  onPromote?: () => void;
}) {
  const otherKind: SavedKind = kind === 'bookmark' ? 'favorite' : 'bookmark';
  const guestOther = useGuestSaves(otherKind);
  const [otherActive, setOtherActive] = useState(otherInitial);
  const [, startTransition] = useTransition();

  const otherIsActive = isGuest ? guestOther.has(articleId) : otherActive;

  function toggleOther() {
    if (isGuest) {
      const saved = guestOther.toggle(articleId);
      trackSaveChange(otherKind, articleId, saved, true);
      if (saved) onPromote?.();
      return;
    }
    const next = !otherActive;
    setOtherActive(next);
    startTransition(async () => {
      const result =
        otherKind === 'bookmark'
          ? await setBookmarkAction({ articleId, bookmarked: next })
          : await setFavoriteAction({ articleId, favorited: next });
      if (!result.ok) {
        setOtherActive(!next);
        toast.error(
          otherKind === 'bookmark'
            ? 'あとで読むの更新に失敗しました'
            : 'お気に入りの更新に失敗しました',
        );
        return;
      }
      trackSaveChange(otherKind, articleId, next, false);
      // 昇格トーストは保存の成功後に出す。楽観的に出すと、失敗時に「あとで読むから外す」を押した記事が
      // どちらの一覧にも残らなくなる
      if (next) onPromote?.();
    });
  }

  return (
    <ActionButtons
      bookmarked={kind === 'bookmark' ? true : otherIsActive}
      favorited={kind === 'favorite' ? true : otherIsActive}
      onBookmark={kind === 'bookmark' ? onUnsave : toggleOther}
      onFavorite={kind === 'favorite' ? onUnsave : toggleOther}
      disabled={isGuest && !guestOther.ready}
    />
  );
}
