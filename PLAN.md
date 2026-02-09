# Trail Portal - 毎日更新ルーティン一括管理ダッシュボード

## 概要
ボタンをクリックするだけでGitHub Actionsを経由してClaude Codeが各プロジェクトを自動更新する、静的HTMLダッシュボード。

## アーキテクチャ

```
┌─────────────────────────────────────────────┐
│          Trail Portal Dashboard              │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐       │
│  │ブログ更新│ │データ収集│ │コード整理│ ...   │
│  │  [実行]  │ │  [実行]  │ │  [実行]  │       │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘      │
│       │            │            │             │
└───────┼────────────┼────────────┼─────────────┘
        │            │            │
        ▼            ▼            ▼
   GitHub API (workflow_dispatch)
        │
        ▼
┌─────────────────────────────────┐
│     GitHub Actions Workflow      │
│  ┌───────────────────────────┐  │
│  │  Claude Code (claude-code  │  │
│  │  GitHub Action) が実行     │  │
│  │  → リポジトリを自動更新    │  │
│  └───────────────────────────┘  │
└─────────────────────────────────┘
```

## フロー
1. ユーザーがダッシュボードのボタンをクリック
2. JavaScript が GitHub API の `workflow_dispatch` を呼び出し
3. GitHub Actions ワークフローが起動
4. ワークフロー内で Claude Code が指定タスクを実行
5. ダッシュボードがワークフローの実行状態をポーリングして表示

## ファイル構成

```
trail-portal/
├── index.html              # メインダッシュボード
├── css/
│   └── style.css           # スタイリング
├── js/
│   ├── app.js              # メインアプリケーションロジック
│   ├── github-api.js       # GitHub API連携モジュール
│   └── config.js           # ルーティン設定（ユーザー設定用）
├── .github/
│   └── workflows/
│       └── claude-update.yml  # Claude Code実行ワークフロー（汎用）
└── README.md               # （ユーザーが要望すれば作成）
```

## 実装ステップ

### Step 1: プロジェクト基盤
- `index.html` 作成（ダッシュボードUI）
- `css/style.css` 作成（モダンなカードベースUI）

### Step 2: ルーティン設定システム
- `js/config.js` 作成
  - ルーティンのリスト定義（名前、説明、対象リポジトリ、プロンプト）
  - GitHub トークン設定用のローカルストレージ連携

### Step 3: GitHub API連携
- `js/github-api.js` 作成
  - `workflow_dispatch` トリガー関数
  - ワークフロー実行ステータス取得関数
  - エラーハンドリング

### Step 4: メインアプリケーション
- `js/app.js` 作成
  - ルーティンカードの動的生成
  - ボタンクリック → ワークフロー起動
  - ステータスのリアルタイムポーリング表示
  - 実行履歴の表示

### Step 5: GitHub Actions ワークフロー
- `.github/workflows/claude-update.yml` 作成
  - `workflow_dispatch` トリガー（inputs でリポジトリ・プロンプトを受け取る）
  - Claude Code GitHub Action を使って指定タスクを実行
  - 結果をサマリーとして出力

### Step 6: セキュリティ & UX
- GitHub トークンはローカルストレージに保存（初回設定画面）
- トークンは画面上でマスク表示
- 実行確認モーダル

## config.js のルーティン設定例

```js
const ROUTINES = [
  {
    id: "blog-update",
    name: "ブログ記事更新",
    description: "最新トレンドに基づいてブログ記事を生成・更新",
    icon: "📝",
    repo: "owner/blog-repo",
    prompt: "最新のトレンドを調査し、ブログ記事を1本作成してください"
  },
  {
    id: "data-report",
    name: "データレポート生成",
    description: "データを収集してレポートを自動生成",
    icon: "📊",
    repo: "owner/data-repo",
    prompt: "最新データを収集し、週次レポートを更新してください"
  },
  {
    id: "code-maintenance",
    name: "コードメンテナンス",
    description: "依存関係の更新とコード品質チェック",
    icon: "🔧",
    repo: "owner/main-app",
    prompt: "依存関係を更新し、リンターの警告を修正してください"
  }
];
```

## 技術的なポイント
- **認証**: GitHub Personal Access Token (PAT) を使用。`repo` と `actions:write` スコープが必要
- **API制限**: GitHub API のレート制限を考慮したポーリング間隔（30秒）
- **Claude Code Action**: `anthropics/claude-code-action@beta` を使用
- **全て静的ファイル**: サーバー不要、GitHub Pages やローカルで直接開ける
