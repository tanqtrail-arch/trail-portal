/**
 * Trail Portal - Routine Configuration
 *
 * Each routine defines a task that can be triggered via GitHub Actions.
 * Users can add/edit/delete routines from the dashboard UI.
 */

const DEFAULT_ROUTINES = [
  {
    id: "trail-news-update",
    name: "TRAIL探究ニュース更新",
    description: "最新の中学受験ニュースと探究学習トピックを調査し、新しい記事を作成・公開する",
    icon: "newspaper",
    repo: "tanqtrail-arch/Trail-tankyu-news-",
    branch: "main",
    prompt: "最新の中学受験ニュースや探究学習に関するトピックを調査し、TRAIL探究ニュースの記事フォーマットに従って新しい記事を1本作成してください。探究ポイント、AI時代の視点、親子で話そうセクションも含めてください。作成後、適切にコミットしてプッシュしてください。"
  },
  {
    id: "trail-news-seo",
    name: "SEO & メタデータ最適化",
    description: "既存記事のSEOメタデータとOGP情報を最適化する",
    icon: "bar_chart",
    repo: "tanqtrail-arch/Trail-tankyu-news-",
    branch: "main",
    prompt: "既存の記事を確認し、SEOメタデータ（title, description, keywords）とOGP情報が適切に設定されているか確認してください。不足があれば追加・最適化し、コミットしてプッシュしてください。"
  },
  {
    id: "trail-news-fix",
    name: "バグ修正 & コード整理",
    description: "リンター警告の修正、未使用コードの削除、パフォーマンス改善",
    icon: "build",
    repo: "tanqtrail-arch/Trail-tankyu-news-",
    branch: "main",
    prompt: "コードベースを確認し、リンター警告の修正、未使用のインポートやコードの削除、明らかなバグの修正を行ってください。変更は最小限にとどめ、コミットしてプッシュしてください。"
  }
];

// Icon mapping: name -> emoji (Material Icons style names to emoji)
const ICON_MAP = {
  newspaper: "\uD83D\uDCF0",
  bar_chart: "\uD83D\uDCCA",
  build: "\uD83D\uDD27",
  code: "\uD83D\uDCBB",
  cloud: "\u2601\uFE0F",
  rocket: "\uD83D\uDE80",
  book: "\uD83D\uDCDA",
  star: "\u2B50",
  refresh: "\uD83D\uDD04",
  check: "\u2705",
  warning: "\u26A0\uFE0F",
  database: "\uD83D\uDDC4\uFE0F",
  globe: "\uD83C\uDF10",
  paint: "\uD83C\uDFA8",
  lock: "\uD83D\uDD12",
  mail: "\uD83D\uDCE7",
  chart: "\uD83D\uDCC8",
  file: "\uD83D\uDCC4",
  folder: "\uD83D\uDCC1",
  terminal: "\uD83D\uDDA5\uFE0F"
};

function getIconEmoji(iconName) {
  return ICON_MAP[iconName] || iconName;
}

/** Storage keys */
const STORAGE_KEYS = {
  TOKEN: "trail_portal_github_token",
  OWNER: "trail_portal_github_owner",
  ROUTINES: "trail_portal_routines",
  HISTORY: "trail_portal_history"
};

/** Load routines from localStorage, or use defaults */
function loadRoutines() {
  const saved = localStorage.getItem(STORAGE_KEYS.ROUTINES);
  if (saved) {
    try { return JSON.parse(saved); } catch (e) { /* fall through */ }
  }
  return [...DEFAULT_ROUTINES];
}

/** Save routines to localStorage */
function saveRoutines(routines) {
  localStorage.setItem(STORAGE_KEYS.ROUTINES, JSON.stringify(routines));
}

/** Load run history */
function loadHistory() {
  const saved = localStorage.getItem(STORAGE_KEYS.HISTORY);
  if (saved) {
    try { return JSON.parse(saved); } catch (e) { /* fall through */ }
  }
  return [];
}

/** Save run history */
function saveHistory(history) {
  // Keep last 50 entries
  const trimmed = history.slice(0, 50);
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(trimmed));
}

/** Get/set GitHub settings */
function getGitHubToken() {
  return localStorage.getItem(STORAGE_KEYS.TOKEN) || "";
}

function setGitHubToken(token) {
  localStorage.setItem(STORAGE_KEYS.TOKEN, token);
}

function getGitHubOwner() {
  return localStorage.getItem(STORAGE_KEYS.OWNER) || "";
}

function setGitHubOwner(owner) {
  localStorage.setItem(STORAGE_KEYS.OWNER, owner);
}
