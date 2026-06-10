const LANG_CACHE_KEY = "translator-languages";

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request(path, options = {}) {
  const url = `${CONFIG.API_BASE}${path}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    CONFIG.REQUEST_TIMEOUT_MS
  );
  let response;

  try {
    response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch (err) {
    if (err.name === "AbortError") {
      throw new ApiError("Превышено время ожидания ответа от сервера перевода", 0);
    }
    throw new ApiError(
      "Не удалось подключиться к серверу перевода. Проверьте интернет или смените API_BASE в js/config.js",
      0
    );
  } finally {
    clearTimeout(timeoutId);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new ApiError("Сервер вернул некорректный ответ", response.status);
  }

  if (!response.ok) {
    const message = data?.error || `Ошибка сервера (${response.status})`;
    throw new ApiError(message, response.status);
  }

  return data;
}

function buildBody(payload) {
  const body = { ...payload };
  if (CONFIG.API_KEY) {
    body.api_key = CONFIG.API_KEY;
  }
  return body;
}

async function getLanguages() {
  const cached = sessionStorage.getItem(LANG_CACHE_KEY);
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch {
      sessionStorage.removeItem(LANG_CACHE_KEY);
    }
  }

  const languages = await request("/languages");
  sessionStorage.setItem(LANG_CACHE_KEY, JSON.stringify(languages));
  return languages;
}

async function translate(text, source, target) {
  return request("/translate", {
    method: "POST",
    body: JSON.stringify(
      buildBody({
        q: text,
        source,
        target,
        format: "text",
      })
    ),
  });
}
