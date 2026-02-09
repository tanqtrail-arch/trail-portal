/**
 * Trail Portal - Routine Configuration
 *
 * Each routine defines a prompt that gets copied to clipboard
 * for pasting into Claude Code.
 */

const DEFAULT_ROUTINES = [
  {
    id: "trail-news-update",
    name: "TRAIL探究ニュース更新",
    description: "最新の中学受験ニュースと探究学習トピックを調査し、新しい記事を作成・公開する",
    icon: "newspaper",
    prompt: "tanqtrail-arch/Trail-tankyu-news- リポジトリをcloneして、最新の中学受験ニュースや探究学習に関するトピックを調査し、TRAIL探究ニュースの記事フォーマットに従って新しい記事を1本作成してください。探究ポイント、AI時代の視点、親子で話そうセクションも含めてください。作成後、適切にコミットしてプッシュしてください。"
  },
  {
    id: "trail-news-seo",
    name: "SEO & メタデータ最適化",
    description: "既存記事のSEOメタデータとOGP情報を最適化する",
    icon: "bar_chart",
    prompt: "tanqtrail-arch/Trail-tankyu-news- リポジトリをcloneして、既存の記事を確認し、SEOメタデータ（title, description, keywords）とOGP情報が適切に設定されているか確認してください。不足があれば追加・最適化し、コミットしてプッシュしてください。"
  },
  {
    id: "trail-news-fix",
    name: "バグ修正 & コード整理",
    description: "リンター警告の修正、未使用コードの削除、パフォーマンス改善",
    icon: "build",
    prompt: "tanqtrail-arch/Trail-tankyu-news- リポジトリをcloneして、コードベースを確認し、リンター警告の修正、未使用のインポートやコードの削除、明らかなバグの修正を行ってください。変更は最小限にとどめ、コミットしてプッシュしてください。"
  }
];

const ICON_MAP = {
  newspaper: "\uD83D\uDCF0",
  bar_chart: "\uD83D\uDCCA",
  build: "\uD83D\uDD27",
  code: "\uD83D\uDCBB",
  rocket: "\uD83D\uDE80",
  book: "\uD83D\uDCDA",
  globe: "\uD83C\uDF10",
  paint: "\uD83C\uDFA8",
  database: "\uD83D\uDDC4\uFE0F",
  terminal: "\uD83D\uDDA5\uFE0F"
};

function getIconEmoji(iconName) {
  return ICON_MAP[iconName] || iconName;
}

const STORAGE_KEYS = {
  ROUTINES: "trail_portal_routines",
  HISTORY: "trail_portal_history"
};

function loadRoutines() {
  const saved = localStorage.getItem(STORAGE_KEYS.ROUTINES);
  if (saved) {
    try { return JSON.parse(saved); } catch (e) { /* fall through */ }
  }
  return [...DEFAULT_ROUTINES];
}

function saveRoutines(routines) {
  localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(routines));
}

function loadHistory() {
  const saved = localStorage.getItem(STORAGE_KEYS.HISTORY);
  if (saved) {
    try { return JSON.parse(saved); } catch (e) { /* fall through */ }
  }
  return [];
}

function saveHistory(history) {
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history.slice(0, 50)));
}
