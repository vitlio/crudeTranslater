const TONE_OPTIONS = [
  { id: "neutral", label: "Нейтральный", hint: "Обычный перевод без изменений" },
  { id: "formal", label: "Официальный", hint: "Деловой и уважительный стиль" },
  { id: "friendly", label: "Дружеский", hint: "Тёплый разговорный тон" },
  { id: "flirt", label: "Флирт", hint: "Комплименты и приятные слова" },
  { id: "profane", label: "Грубый", hint: "Разговорный стиль с матом" },
  { id: "poetic", label: "Поэтичный", hint: "Образные и метафоричные формулировки" },
  { id: "humorous", label: "Юмористический", hint: "Шутливые вставки и ирония" },
  { id: "sarcastic", label: "Саркастичный", hint: "Едкий сарказм" },
  { id: "business", label: "Деловой", hint: "Корпоративный канцелярит" },
];

function normalizeLang(code) {
  if (!code) return "en";
  const base = code.split("-")[0].toLowerCase();
  if (base === "zh") return "zh";
  return base;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function replaceAll(text, pairs) {
  let out = text;
  for (const [from, to] of pairs) {
    out = out.replace(new RegExp(from, "gi"), to);
  }
  return out;
}

function insertEveryNWords(text, words, n) {
  const parts = text.split(/(\s+)/);
  let wordCount = 0;
  let out = "";

  for (const part of parts) {
    if (!part.trim()) {
      out += part;
      continue;
    }
    wordCount++;
    if (wordCount > 1 && wordCount % n === 0) {
      out += `${pick(words)} `;
    }
    out += part;
  }

  return out.trim();
}

const toneHandlers = {
  neutral(text) {
    return text;
  },

  formal(text, lang) {
    if (lang === "ru") {
      let out = replaceAll(text, [
        [String.raw`\bпривет\b`, "Здравствуйте"],
        [String.raw`\bспасибо\b`, "Благодарю Вас"],
        [String.raw`\bпожалуйста\b`, "Будьте добры"],
        [String.raw`\bда\b`, "Да"],
        [String.raw`\bнет\b`, "Нет"],
      ]);
      if (out.length > 24 && !/^уважаем/i.test(out)) {
        out = `Уважаемый адресат, ${out.charAt(0).toLowerCase()}${out.slice(1)}`;
      }
      if (!/[.!?]$/.test(out)) out += ".";
      return out;
    }

    let out = replaceAll(text, [
      [String.raw`\bhello\b`, "Greetings"],
      [String.raw`\bhi\b`, "Good day"],
      [String.raw`\bthanks\b`, "Thank you kindly"],
      [String.raw`\bplease\b`, "Kindly"],
    ]);
    if (out.length > 24) {
      out = `Dear Sir or Madam, ${out.charAt(0).toLowerCase()}${out.slice(1)}`;
    }
    if (!/[.!?]$/.test(out)) out += ".";
    return out;
  },

  friendly(text, lang) {
    if (lang === "ru") {
      let out = text;
      if (out.length < 80) out = `Слушай, ${out.charAt(0).toLowerCase()}${out.slice(1)}`;
      out = out.replace(/\.$/, "!");
      if (!/[!?]$/.test(out)) out += "!";
      return out;
    }

    let out = text.replace(/\.$/, "!");
    if (!/^(hey|hi|hello)\b/i.test(out)) out = `Hey! ${out}`;
    if (!/[!?]$/.test(out)) out += "!";
    return out;
  },

  flirt(text, lang) {
    if (lang === "ru") {
      const prefixes = ["Знаешь, ", "Милый, ", "Дорогой, ", "Красавчик, "];
      const suffixes = [
        " — ты просто огонь!",
        " 😉",
        " — с тобой приятно общаться",
        " 💫",
      ];
      let out = `${pick(prefixes)}${text.charAt(0).toLowerCase()}${text.slice(1)}`;
      out = out.replace(/\.$/, pick(suffixes));
      if (!/[!?💫😉]/.test(out.slice(-4))) out += pick(suffixes);
      return out;
    }

    const prefixes = ["Hey there, ", "Hi gorgeous, ", "Sweetie, "];
    const suffixes = [" 😘", " — you're amazing", " ✨"];
    let out = `${pick(prefixes)}${text.charAt(0).toLowerCase()}${text.slice(1)}`;
    if (!/[.!?]/.test(out.slice(-2))) out += pick(suffixes);
    return out;
  },

  profane(text, lang) {
    if (lang === "ru") {
      const interjections = ["блин", "чёрт", "нахрен", "ё-моё", "бля"];
      let out = insertEveryNWords(text, interjections, 4);
      out = out.replace(/,\s*/g, ", блин, ");
      if (!/блин|чёрт|нахрен|ё-моё|бля/i.test(out)) {
        out = `Ну ${pick(interjections)}, ${out.charAt(0).toLowerCase()}${out.slice(1)}`;
      }
      return out;
    }

    const interjections = ["damn", "hell", "crap", "bloody"];
    let out = insertEveryNWords(text, interjections, 4);
    if (!/damn|hell|crap|bloody/i.test(out)) {
      out = `Well, ${pick(interjections)}, ${out.charAt(0).toLowerCase()}${out.slice(1)}`;
    }
    return out;
  },

  poetic(text, lang) {
    if (lang === "ru") {
      const frames = [
        (t) => `Словно шёпот ветра: «${t}»`,
        (t) => `В глубине души звучит: ${t}`,
        (t) => `Как звёздный свет на воде — ${t}`,
      ];
      return pick(frames)(text.replace(/\.$/, ""));
    }

    const frames = [
      (t) => `Like moonlight on still water: "${t}"`,
      (t) => `Whispered by the evening breeze: ${t}`,
      (t) => `A verse unwritten reads: ${t}`,
    ];
    return pick(frames)(text.replace(/\.$/, ""));
  },

  humorous(text, lang) {
    if (lang === "ru") {
      const suffixes = [" (ахах)", " — ну смешно же!", " 😄", " — классика жанра!"];
      let out = text.replace(/\.$/, "");
      return out + pick(suffixes);
    }

    const suffixes = [" lol", " — classic!", " 😄", " (no cap)"];
    return text.replace(/\.$/, "") + pick(suffixes);
  },

  sarcastic(text, lang) {
    if (lang === "ru") {
      return `Ну конечно, ${text.charAt(0).toLowerCase()}${text.slice(1).replace(/\.$/, "")}. Кто бы сомневался.`;
    }
    return `Oh sure, ${text.charAt(0).toLowerCase()}${text.slice(1).replace(/\.$/, "")}. Totally believable.`;
  },

  business(text, lang) {
    if (lang === "ru") {
      return `В рамках согласованного процесса сообщаем: ${text.replace(/\.$/, "")}. Просим учесть при планировании.`;
    }
    return `Per our aligned workflow: ${text.replace(/\.$/, "")}. Please factor this into planning.`;
  },
};

function applyTone(text, toneId, langCode) {
  if (!text || toneId === "neutral") return text;
  const lang = normalizeLang(langCode);
  const handler = toneHandlers[toneId];
  if (!handler) return text;
  return handler(text, lang);
}

function populateToneSelect(selectEl, savedTone) {
  selectEl.innerHTML = "";
  for (const tone of TONE_OPTIONS) {
    const opt = document.createElement("option");
    opt.value = tone.id;
    opt.textContent = tone.label;
    opt.title = tone.hint;
    selectEl.appendChild(opt);
  }
  const tone = savedTone || CONFIG.DEFAULT_TONE;
  if ([...selectEl.options].some((o) => o.value === tone)) {
    selectEl.value = tone;
  }
}
