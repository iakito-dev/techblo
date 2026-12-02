import type { MetadataRoute } from 'next';
import { SITE_DESCRIPTION } from '@/lib/seo';

/**
 * PWA マニフェスト。ホーム画面追加やインストール時の表示に使う。
 * アイコンは app/icon.svg(scalable)・app/apple-icon(iOS)・/maskable-icon(Android アダプティブ)を参照。
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    // インストール識別子を start_url から固定し、再インストール/パス変更でも同一アプリ扱いにする。
    id: '/',
    name: 'テクブロ｜テック企業の技術ブログを毎日まとめて読む',
    short_name: 'テクブロ',
    description: SITE_DESCRIPTION,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#FAFAF8',
    // viewport.themeColor(app/layout.tsx)と揃える。アプリは offwhite のライトテーマ。
    theme_color: '#FAFAF8',
    lang: 'ja',
    categories: ['news', 'productivity'],
    icons: [
      { src: '/icon.svg', type: 'image/svg+xml', sizes: 'any', purpose: 'any' },
      { src: '/apple-icon', type: 'image/png', sizes: '180x180' },
      // Android アダプティブアイコン用。安全領域(中央 80%)にドットマークを収め、地は全面ティール。
      { src: '/maskable-icon', type: 'image/png', sizes: '512x512', purpose: 'maskable' },
    ],
    // ホーム画面のアイコン長押し(Android)・タスクバー / Dock の右クリック(デスクトップ)から直接開く先。
    // 読み返しの入口(あとで読む・お気に入り)と、フィードの代表的な切り口(未読・人気)を、
    // キーボードショートカット g → b / f / u / p と同じ遷移先で並べる。プラットフォームが先頭から
    // 数件しか出さないことがあるので、使う頻度の高い順に置く。
    shortcuts: [
      { name: 'あとで読む', url: '/bookmarks', description: 'あとで読むに保存した記事' },
      {
        name: '未読の記事',
        url: '/?read=unread',
        description: 'まだ開いていない記事だけのフィード',
      },
      { name: '人気の記事', url: '/?sort=popular', description: 'よく読まれている記事のフィード' },
      { name: 'お気に入り', url: '/favorites', description: 'お気に入りに保存した記事' },
    ],
  };
}
