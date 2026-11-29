# Techblo 要件定義書

## 1. プロダクト概要

企業のエンジニアリングブログを1箇所に集約し、優れたUI/UXで快適に閲覧できるWebサービス。AI要約によって短時間で情報をキャッチアップでき、購読企業のカスタマイズやブックマークによる個人最適化も可能。

### ターゲットユーザー
- ソフトウェアエンジニア
- AI/機械学習に関心のある人
- 技術トレンドを効率的にキャッチアップしたい人

## 2. 公開範囲・認証

- **公開範囲**: 完全公開Webサービス(誰でも閲覧可能)
- **認証**: ゲスト閲覧可 + ログインは任意
  - ログイン不要で記事一覧・要約閲覧が可能
  - ブックマーク・お気に入り・購読企業設定はログイン必須
- **認証方式**: 検討中(Google / GitHub OAuth 想定)

## 3. 機能要件

### 3.1 コア機能(MVP必須)

| 機能 | 概要 |
|---|---|
| 記事集約 | 各企業のRSSを定期取得しDB保存 |
| 一覧表示 | カード形式UI、日付順がデフォルト |
| AI要約 | 各記事を3行で要約しカードに表示 |
| 外部リンク | カードクリック/「続きを読む」で元ブログへ遷移 |
| 企業フィルタ | 表示対象の企業を絞り込み |

### 3.2 個人化機能(ログインユーザー向け)

| 機能 | 概要 |
|---|---|
| ブックマーク | 後で読む用途。一覧から見返せる |
| お気に入り | 良かった記事を残す |
| 購読企業設定 | チェックボックスで購読企業を選択、一覧に反映 |

### 3.3 並び替え・発見

- **日付順**(デフォルト): 公開日新しい順
- **人気順**: サイト内クリック数 + ブックマーク数の合算スコア
  - ※ サービス公開初期はデータが少ないため、デフォルトは日付順

### 3.4 AI要約

- **生成タイミング**: RSS取得時にバッチで一括生成
- **保存先**: DBに記事レコードと紐づけて保存(再生成しない)
- **表示形式**: カード上に3行で表示
- **コスト管理**: 記事数 × 1回 で固定化できるため予算計画しやすい

## 4. 対象ブログ(MVP)

公式RSSが提供されている日本企業6社からスタート。以下は MVP 時点の一覧で、その後追加して現在の対象企業は `scripts/seed.ts`(企業マスタの真実源)を参照。

| # | 企業 | RSS URL | 配信形式 |
|---|---|---|---|
| 1 | LINEヤフー Tech Blog | `https://techblog.lycorp.co.jp/ja/feed/index.xml` | 抜粋 |
| 2 | メルカリ Engineering | `https://engineering.mercari.com/blog/feed.xml` | Full content |
| 3 | LayerX エンジニアブログ | `https://tech.layerx.co.jp/feed` | Full content |
| 4 | DeNA Engineering | `https://engineering.dena.com/blog/index.xml` | 抜粋 |
| 5 | サーバーワークス | `https://blog.serverworks.co.jp/feed` | 抜粋 |
| 6 | クラスメソッド DevelopersIO | `https://dev.classmethod.jp/feed/` | 抜粋 |
| 7 | e-dash Tech Blog | `https://zenn.dev/p/edash_tech_blog/feed` | 抜粋 |

### MVPから除外(将来フェーズで検討)
- **Anthropic** / **Claude日本語ブログ** — 公式RSS無し。HTMLスクレイピングが必要なため次フェーズで対応(その後、Engineering ブログはコミュニティ製フィード経由で取り込み済み。`scripts/seed.ts` の `anthropic-engineering`)
- **OpenAI** — RSSはあるが、AI企業対応は次フェーズでまとめて追加予定

### 補足事項
- **本文抽出**: Full contentでないフィード(LINEヤフー、DeNA、サーバーワークス、クラスメソッド)はAI要約精度のため、記事URLからHTMLを取得し本文抽出(`@mozilla/readability` 等)
- **クラスメソッド記事量**: DevelopersIOは1日数十本ペース。表示量調整や著者/タグでのフィルタ機能を後で検討(現在は `scripts/seed.ts` で取り込みを止めている(`enabled: false`))

## 5. 非機能要件

| 項目 | 方針 |
|---|---|
| デバイス | レスポンシブWeb(モバイル/PC両対応) |
| パフォーマンス | 初期表示2秒以内目標 |
| RSS更新頻度 | 1時間に1回(Trigger.dev の cron `fetch-feed-articles`) |
| ホスティング | 個人運用前提でコスト最小化 |

## 6. 未決事項 / 次フェーズで検討

> 要件定義時点の一覧。決まったものは取り消し線 + 決定内容と ADR を添えている(現状の仕様は `docs/features/*.md` が真実源)。

- ~~認証プロバイダー(Google / GitHub / 両方)~~ → Google / GitHub / Discord(Better Auth)
- ~~技術スタック選定~~ → `TECH_STACK.md`(ADR-0001)
- ~~ホスティング先(Vercel, Cloudflare, Render等)~~ → Vercel + Supabase Postgres(ADR-0033)
- ~~AI要約に使用するLLM(Claude Haiku / GPT-4o-mini 等)~~ → Gemini(Vercel AI SDK 経由で差し替え可能。ADR-0026)
- ~~タグ/カテゴリ機能(Frontend, AI, SRE等での分類)~~ → AI生成タグ(ADR-0027 / 0032)と職能カテゴリ(ADR-0034)
- 検索機能(タイトル/本文/要約)— タイトル・抜粋・企業名・AI要約の概要/タグの部分一致は実装済み(ADR-0022)。本文は未対応
- 新着通知(メール/Webプッシュ)— 未実装。代わりに公開 RSS を企業・タグ・カテゴリ別に配信(ADR-0039)
- 海外テックブログの取り込み(Netflix, Uber, Airbnb等)
- 翻訳機能の要否

## 7. スコープ外(将来検討)

- ネイティブモバイルアプリ
- コメント機能・SNS的な機能
- 記事の全文表示(著作権配慮で外部リンクのみ)
- ユーザー投稿型のブログ追加
