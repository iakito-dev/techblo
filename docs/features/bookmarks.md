# Feature: bookmarks(ブックマーク)

## 概要

「後で読む」用途で記事を一時的に保存。読了後は削除して未読リストを整理する想定。

未ログインでも保存・一覧閲覧が可能で、ゲストは localStorage(article ID 配列)に保持する。ログインすると localStorage の保存が DB へマージされ永続化される(ADR-0017)。client ストアは `app/_composition/article/use-guest-saves.ts`、移行は `guest-saves-migrator.tsx`、bulk 追加は Repository の `addMany`。

ゲストの保存ボタンはカードごとに `useGuestSaves` を持つ。トグルは hook の state ではなく localStorage の現在値を読んで反転し(`toggleGuestSave`)、書き込み後に同一タブの他の hook へカスタムイベント(`techblo:guest-saves-change`)で知らせる。以前はカードごとの state(mount 時点の集合)で localStorage を丸ごと上書きしていたため、ゲストが 2 件目を保存すると 1 件目が消え、最後に押した 1 件しか残らなかった(お気に入りも同じ)。

## ユーザーストーリー

- ログインユーザーとして、気になる記事を後で読むために保存したい
- ログインユーザーとして、ブックマーク一覧から記事を選んで読みたい
- ログインユーザーとして、読み終えたブックマークを削除したい

## 画面/UI

- 各カードに ブックマークボタン(🔖 アイコン)
- ナビ: 「ブックマーク」リンク → `/bookmarks`
- 一覧画面: 同じカードUI。絞り込み + 並び替え(下記「一覧の絞り込み・並び替え」)
- 解除時は即削除せずフェードアウト + トースト「ブックマークを解除しました [元に戻す]」(5秒)。Undo で元の位置に復元
- カードのお気に入り(♥)を追加すると、トーストに「あとで読むから外す」操作が付く(お気に入りへの昇格。詳細は [favorites.md](favorites.md) のエッジケース)
- 空状態はアイコン(角丸タイルにブックマーク / ハート)+ 見出し + 説明 + 「フィードを見る」ボタン。フィードの空状態(`FeedEmptyState` 等)と同じ構成・寸法にそろえる(お気に入り・閲覧履歴も同じ。以前は素のアイコン・小さな見出し・文字リンクで、タブを切り替えるたびに別物に見えていた)。絞り込み 0 件の「絞り込みをクリア」も同じくボタンにする。1〜2件時はグリッド下に薄い補足 + 導線(「フィードを見る →」。補足は文節単位で折り、リンクは 1 語として折り返さない。以前はモバイル幅で「フィ / ードを見る →」と語の途中で割れていた。当たり判定は負マージンで 24px 以上)
- 左右ガターはフィード・設定・記事ページと同じ(<md は `MOBILE_GUTTER_CLASS`、md 24px、lg+ 32px)。お気に入り・閲覧履歴も同じ。以前は lg+ だけ 24px のままで、サイドバーで画面を切り替えるたびに見出しと一覧の左端が 8px ずれていた
- モバイル: 下部タブの「保存」

## データモデル

```ts
// db/schema/bookmarks.ts
bookmarks: {
  id: uuid(PK)
  user_id: uuid(FK → users, ON DELETE CASCADE)
  article_id: uuid(FK → articles, ON DELETE CASCADE)
  created_at: timestamptz
  // UNIQUE (user_id, article_id)
}
```

## API / Server Action

> シグネチャは公開 API の形を示す。実装は application 層の usecase、DB アクセスは infrastructure 層の Repository。`web/queries.ts` は composition root。

```ts
// features/bookmarks/web/queries.ts
listBookmarks({ userId, cursor, limit }): Promise<Result<...>>
isBookmarked({ userId, articleId }): Promise<boolean>

// features/bookmarks/web/actions.ts
addBookmark({ articleId }): Promise<Result<void, BookmarkError>>
removeBookmark({ articleId }): Promise<Result<void, BookmarkError>>
toggleBookmark({ articleId }): Promise<Result<{ added: boolean }, BookmarkError>>
```

## ビジネスルール

- ログイン必須(未ログインで操作 → ログインモーダル表示)
- 同じ記事を重複ブックマーク不可(UNIQUE制約 + ON CONFLICT DO NOTHING)
- 削除済み記事(`articles.deleted_at`)はブックマーク追加不可
- 並び順: ブックマーク追加日時の降順

## エッジケース

- 連打 → UI側で `useOptimistic` で即更新、Server Actionは冪等
- 楽観的更新の失敗 → ロールバック + トースト表示
- 元記事が削除された → 一覧から非表示(JOIN で除外)

## メトリクス

PostHog のイベント(一覧と規約は [observability.md §4](../architecture/observability.md)):

| イベント | プロパティ | 発火 |
|---|---|---|
| `bookmark_added` / `bookmark_removed` | articleId, isGuest | `ArticleActions` / `SavedArticlesView`(`app/_composition/article/track-save.ts`)。ログイン時は Server Action 成功後、ゲストは localStorage 書き込み時 |

- ブックマーク追加レート(表示比)
- ブックマーク → お気に入り 昇格率
- 平均保持期間(追加から削除まで)

## 関連

- ADR-0006 (ブックマークとお気に入りの2階層)
- 機能: favorites(類似機能、UI共通化)

## 実装状況

実装済み(ADR-0013)。
- `features/bookmarks`(4層): `setBookmark` / `listBookmarkedArticleIds`、`setBookmarkAction`(セッションは `lib/auth` 直取得)、`getBookmarkedArticleIds`。`onConflictDoNothing` で冪等。
- 記事カードの🔖は横断 UI `app/_composition/article/article-actions.tsx`(client・楽観更新)。`features/feed` は保存系を import せず `ArticleCard` の `actions` スロットで受ける。
- `/bookmarks`(`app/(app)/bookmarks/page.tsx`。ゲストは `GuestSavedArticles` で localStorage の保存を表示)が `getBookmarkedArticleIds` → `features/feed` の `getArticlesByIds` で記事本体を取得し追加順に表示。空状態あり。

## 一覧の絞り込み・並び替え

`/bookmarks` と `/favorites`(ログイン・ゲスト共通の `SavedArticlesView`)の一覧上部に追加。状態は component state のみで URL には載せない(離脱でリセット)。

- キーワード絞り込み: タイトル・企業名・AI要約の概要/タグへの部分一致。NFKC + 小文字化で正規化し、空白(全角含む)区切りは AND。保存一覧はページングせず全件を読み込むため、絞り込みも全件が対象
- 並び替え: 保存した順(新しい順・既定)/ 保存した順(古い順)/ 公開日が新しい順 / 公開日が古い順。古い保存順は、あとで読むを溜まった順に消化する読み方向け(以前は保存した順が新しい順しか無く、最初に保存した記事は一覧の末尾までスクロールしないと出なかった)
- 件数表示: 「N件」、絞り込み中は「N件 / 全M件」。0 件のときは空状態が同じことを伝えるので件数行を出さない(お気に入り・閲覧履歴も同じ)
- 絞り込み中は、カードのタイトル・概要・企業名・タグのうち絞り込み語に一致した箇所を、フィードの検索結果と同じ `<mark>` で強調する(`ArticleCard` の `highlight` に入力中の語を渡す。語に一致するタグは先頭に寄せる)。以前は件数だけが減り、なぜその記事が残ったのか(タグや概要にしか語が無い記事など)がカードから分からなかった。閲覧履歴(`/history`)の絞り込みも同じ
- 絞り込み結果 0 件: 「一致する記事がありません」+「絞り込みをクリア」(主導線)+「フィード全体で検索」(同じ語で `/?q=` へ。`feedSearchHref`)。保存 0 件の空状態とは別。保存した記事の中に無かった語は、まだ読んでいない記事を探したい場面が多いが、以前はクリアしか押せず、フィードへ移って同じ語を打ち直す必要があった。空状態は閲覧履歴と共通の `SavedFilterEmptyState`
- 入力は lg 未満 16px(iOS の自動ズーム回避)。コントロールは 2 件以上の保存がある時に表示
- ロジックは `app/_composition/article/saved-articles-filter.ts`(純関数・unit test あり)、UI は `saved-articles-controls.tsx`
