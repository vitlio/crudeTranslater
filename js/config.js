// Настройки API LibreTranslate.
// Если зеркало недоступно или блокирует CORS — смените API_BASE на другое из списка:
// https://docs.libretranslate.com/community/mirrors/
const CONFIG = {
  API_BASE: "https://translate.fedilab.app",
  API_KEY: "",
  DEBOUNCE_MS: 500,
  REQUEST_TIMEOUT_MS: 30000,
  DEFAULT_SOURCE: "auto",
  DEFAULT_TARGET: "en",
  DEFAULT_TONE: "neutral",
  STORAGE_KEY: "translator-settings",
};
