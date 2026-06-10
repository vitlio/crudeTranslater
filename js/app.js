const sourceLang = document.getElementById("source-lang");
const targetLang = document.getElementById("target-lang");
const sourceText = document.getElementById("source-text");
const targetText = document.getElementById("target-text");
const detectedLabel = document.getElementById("detected-label");
const charCount = document.getElementById("char-count");
const targetStatus = document.getElementById("target-status");
const statusText = document.getElementById("status-text");
const targetError = document.getElementById("target-error");
const btnSwap = document.getElementById("btn-swap");
const btnClear = document.getElementById("btn-clear");
const btnTranslate = document.getElementById("btn-translate");
const btnCopy = document.getElementById("btn-copy");
const btnSpeak = document.getElementById("btn-speak");
const toneSelect = document.getElementById("tone-select");
const toneHint = document.getElementById("tone-hint");

let debounceTimer = null;
let requestId = 0;
let lastDetected = null;
let lastRawTranslation = "";
let languages = [];

function loadSettings() {
  try {
    const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveSettings() {
  localStorage.setItem(
    CONFIG.STORAGE_KEY,
    JSON.stringify({
      source: sourceLang.value,
      target: targetLang.value,
      tone: toneSelect.value,
      text: sourceText.value,
    })
  );
}

function updateToneHint() {
  const tone = TONE_OPTIONS.find((t) => t.id === toneSelect.value);
  toneHint.textContent = tone ? tone.hint : "";
}

function renderTranslation() {
  if (!lastRawTranslation) {
    targetText.textContent = "";
    updateActionButtons();
    return;
  }
  targetText.textContent = applyTone(
    lastRawTranslation,
    toneSelect.value,
    targetLang.value
  );
  updateActionButtons();
}

function populateSelects(langList) {
  const saved = loadSettings();
  const sourceValue = saved.source || CONFIG.DEFAULT_SOURCE;
  const targetValue = saved.target || CONFIG.DEFAULT_TARGET;

  sourceLang.innerHTML = "";
  const autoOpt = document.createElement("option");
  autoOpt.value = "auto";
  autoOpt.textContent = getLanguageName("auto");
  sourceLang.appendChild(autoOpt);

  targetLang.innerHTML = "";

  const sorted = [...langList].sort((a, b) =>
    getLanguageName(a.code).localeCompare(getLanguageName(b.code), "ru")
  );

  for (const lang of sorted) {
    const srcOpt = document.createElement("option");
    srcOpt.value = lang.code;
    srcOpt.textContent = getLanguageName(lang.code);
    sourceLang.appendChild(srcOpt);

    const tgtOpt = document.createElement("option");
    tgtOpt.value = lang.code;
    tgtOpt.textContent = getLanguageName(lang.code);
    targetLang.appendChild(tgtOpt);
  }

  if ([...sourceLang.options].some((o) => o.value === sourceValue)) {
    sourceLang.value = sourceValue;
  }
  if ([...targetLang.options].some((o) => o.value === targetValue)) {
    targetLang.value = targetValue;
  }

  if (saved.text) {
    sourceText.value = saved.text;
    updateCharCount();
  }
}

function updateCharCount() {
  charCount.textContent = String(sourceText.value.length);
}

function updateDetectedLabel(detected) {
  if (sourceLang.value !== "auto" || !detected) {
    detectedLabel.hidden = true;
    detectedLabel.textContent = "";
    return;
  }
  const name = getLanguageName(detected.language);
  const conf = Math.round(detected.confidence);
  detectedLabel.textContent = `${name} · ${conf}%`;
  detectedLabel.hidden = false;
}

function setLoading(loading) {
  targetStatus.hidden = !loading;
  statusText.textContent = "Переводим…";
  btnTranslate.disabled = loading;
}

function showError(message) {
  targetError.textContent = message;
  targetError.hidden = false;
}

function hideError() {
  targetError.hidden = true;
  targetError.textContent = "";
}

function updateActionButtons() {
  const hasResult = targetText.textContent.trim().length > 0;
  btnCopy.disabled = !hasResult;
  btnSpeak.disabled = !hasResult;
}

async function doTranslate() {
  const text = sourceText.value.trim();
  hideError();

  if (!text) {
    requestId++;
    setLoading(false);
    lastRawTranslation = "";
    targetText.textContent = "";
    lastDetected = null;
    updateDetectedLabel(null);
    updateActionButtons();
    return;
  }

  const source = sourceLang.value;
  const target = targetLang.value;

  if (source !== "auto" && source === target) {
    requestId++;
    setLoading(false);
    showError("Исходный и целевой языки совпадают. Выберите другой язык.");
    return;
  }

  const currentId = ++requestId;
  setLoading(true);

  try {
    const result = await translate(text, source, target);
    if (currentId !== requestId) return;

    lastRawTranslation = result.translatedText || "";
    renderTranslation();

    if (result.detectedLanguage) {
      lastDetected = result.detectedLanguage;
      updateDetectedLabel(lastDetected);
    }

  } catch (err) {
    if (currentId !== requestId) return;
    lastRawTranslation = "";
    targetText.textContent = "";
    updateActionButtons();

    const message =
      err instanceof ApiError
        ? err.message
        : "Произошла непредвиденная ошибка при переводе";
    showError(message);
  } finally {
    if (currentId === requestId) {
      setLoading(false);
    }
  }
}

function scheduleTranslate() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(doTranslate, CONFIG.DEBOUNCE_MS);
}

function swapLanguages() {
  const src = sourceLang.value;
  const tgt = targetLang.value;

  if (src === "auto") {
    if (lastDetected) {
      sourceLang.value = tgt;
      targetLang.value = lastDetected.language;
    } else {
      sourceLang.value = tgt;
      targetLang.value = CONFIG.DEFAULT_TARGET;
    }
  } else {
    sourceLang.value = tgt;
    targetLang.value = src;
  }

  const translated = lastRawTranslation || targetText.textContent;
  if (translated) {
    sourceText.value = translated;
    updateCharCount();
  }

  lastDetected = null;
  updateDetectedLabel(null);
  saveSettings();
  doTranslate();
}

function clearSource() {
  clearTimeout(debounceTimer);
  requestId++;
  setLoading(false);
  sourceText.value = "";
  lastRawTranslation = "";
  targetText.textContent = "";
  lastDetected = null;
  updateCharCount();
  updateDetectedLabel(null);
  hideError();
  updateActionButtons();
  saveSettings();
  sourceText.focus();
}

async function copyResult() {
  const text = targetText.textContent;
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
    btnCopy.classList.add("copied");
    setTimeout(() => btnCopy.classList.remove("copied"), 1500);
  } catch {
    showError("Не удалось скопировать текст в буфер обмена");
  }
}

function speakResult() {
  const text = targetText.textContent;
  if (!text || !window.speechSynthesis) return;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = targetLang.value;
  window.speechSynthesis.speak(utterance);
}

sourceText.addEventListener("input", () => {
  updateCharCount();
  saveSettings();
  scheduleTranslate();
});

sourceLang.addEventListener("change", () => {
  lastDetected = null;
  updateDetectedLabel(null);
  saveSettings();
  doTranslate();
});

targetLang.addEventListener("change", () => {
  saveSettings();
  doTranslate();
});

toneSelect.addEventListener("change", () => {
  updateToneHint();
  saveSettings();
  renderTranslation();
});

btnSwap.addEventListener("click", swapLanguages);
btnClear.addEventListener("click", clearSource);
btnTranslate.addEventListener("click", () => {
  clearTimeout(debounceTimer);
  doTranslate();
});
btnCopy.addEventListener("click", copyResult);
btnSpeak.addEventListener("click", speakResult);

async function init() {
  const saved = loadSettings();
  populateToneSelect(toneSelect, saved.tone);
  updateToneHint();

  try {
    languages = await getLanguages();
    populateSelects(languages);
  } catch (err) {
    const message =
      err instanceof ApiError
        ? err.message
        : "Не удалось загрузить список языков";
    showError(message);

    targetLang.innerHTML = "";
    const fallback = document.createElement("option");
    fallback.value = CONFIG.DEFAULT_TARGET;
    fallback.textContent = getLanguageName(CONFIG.DEFAULT_TARGET);
    targetLang.appendChild(fallback);
    targetLang.value = CONFIG.DEFAULT_TARGET;
  }

  updateCharCount();
  updateActionButtons();

  if (sourceText.value.trim()) {
    doTranslate();
  }
}

init();
