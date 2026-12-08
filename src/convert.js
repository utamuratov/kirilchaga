import { toCyrillic, toLatin, isMostlyCyrillic } from "./transliterate.js";

// Matn yo'nalishini aniqlab, o'giradi.
export function convert(text) {
  const toLat = isMostlyCyrillic(text);
  return {
    result: toLat ? toLatin(text) : toCyrillic(text),
    target: toLat ? "latin" : "cyrillic",
  };
}

const TITLES = {
  cyrillic: "Кириллча",
  latin: "Lotincha",
};

function shorten(s, max = 120) {
  const oneLine = s.replace(/\s+/g, " ").trim();
  return oneLine.length > max ? oneLine.slice(0, max - 1) + "…" : oneLine;
}

// inline_query uchun answerInlineQuery parametrlarini quradi.
export function buildInlineAnswer(query) {
  const text = (query ?? "").trim();

  if (!text) {
    return {
      results: [],
      cache_time: 300,
      button: { text: "Lotincha yozing — kirillcha chiqadi", start_parameter: "help" },
    };
  }

  const { result, target } = convert(text);
  return {
    results: [
      {
        type: "article",
        id: target,
        title: TITLES[target],
        description: shorten(result),
        input_message_content: { message_text: result },
      },
    ],
    cache_time: 30,
  };
}
