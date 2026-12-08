import { toCyrillic, toLatin, toNewLatin, isMostlyCyrillic } from "./transliterate.js";

// Popupda chap tomonda chiqadigan logo (repo public bo'lgani uchun GitHub'dan olinadi).
// JPEG: shaffof PNG popupda chiqmadi. Rasm o'zgarsa, fayl nomini ham o'zgartiring —
// Telegram rasmni URL bo'yicha keshlaydi.
export const LOGO_URL =
  "https://raw.githubusercontent.com/utamuratov/kirilchaga/main/assets/logo.jpg";

const THUMB = { thumbnail_url: LOGO_URL, thumbnail_width: 240, thumbnail_height: 240 };

// O'girilmaydigan qismlar: havola, email, @username, domen (kun.uz, t.me/...).
// Oxiridagi tinish belgisi (nuqta, vergul...) havolaga qo'shilmaydi.
const END = String.raw`(?=[.,!?;:)»"']*(?:\s|$))`;
const PROTECTED = new RegExp(
  [
    String.raw`(?:https?:\/\/|www\.)\S+?${END}`,
    String.raw`[\w.+-]+@[\w-]+(?:\.[\w-]+)+`,
    String.raw`@\w+`,
    String.raw`\b[\w-]+(?:\.[\w-]+)*\.(?:uz|com|ru|org|net|me|io|info|edu|gov|app|dev)\b(?:\/\S*?${END})?`,
  ].join("|"),
  "gi"
);

// Himoyalangan qismlarni o'z holicha qoldirib, qolganini fn bilan o'giradi.
function convertOutsideProtected(text, fn) {
  let out = "";
  let last = 0;
  for (const m of text.matchAll(PROTECTED)) {
    out += fn(text.slice(last, m.index)) + m[0];
    last = m.index + m[0].length;
  }
  return out + fn(text.slice(last));
}

// Matn yo'nalishini aniqlab, o'giradi.
export function convert(text) {
  // Yo'nalish faqat oddiy matn bo'yicha aniqlanadi: lotincha havola kirillcha gapni buzmasin.
  const toLat = isMostlyCyrillic(text.replace(PROTECTED, " "));
  return {
    result: convertOutsideProtected(text, toLat ? toLatin : toCyrillic),
    target: toLat ? "latin" : "cyrillic",
    // Yangi lotin alifbosidagi variant (Ö, Ğ, Ş, Ç): kirillchadan — to'g'ridan-to'g'ri,
    // lotinchadan — eski harflarni almashtirib.
    modern: convertOutsideProtected(
      text,
      toLat ? (t) => toLatin(t, { modern: true }) : toNewLatin
    ),
  };
}

const TITLES = {
  cyrillic: "Кириллчага ўгириш",
  latin: "Lotinchaga o'girish",
  modern: "Yangi lotin alifbosida (Ö, Ğ, Ş, Ç)",
};

function shorten(s, max = 120) {
  const oneLine = s.replace(/\s+/g, " ").trim();
  return oneLine.length > max ? oneLine.slice(0, max - 1) + "…" : oneLine;
}

// Bo'sh so'rovda: bot nima qilishini va misolni ko'rsatadi.
function helpResult(botUsername) {
  const u = botUsername ? `@${botUsername}` : "@bot";
  return {
    type: "article",
    id: "help",
    title: "Lotinchadan kirillchaga va kirillchadan lotinchaga",
    description: "Misol: Assalomu alaykum! → Ассалому алайкум!\nАссалому алайкум! → Assalomu alaykum!",
    ...THUMB,
    input_message_content: {
      message_text: [
        "Lotinchani kirillchaga va kirillchani lotinchaga o'giraman.",
        "",
        `Istalgan chatda yozing: ${u} Assalomu alaykum!`,
        "Popupdagi variantni bossangiz, «Ассалому алайкум!» yuboriladi.",
      ].join("\n"),
    },
  };
}

// inline_query uchun answerInlineQuery parametrlarini quradi.
export function buildInlineAnswer(query, { botUsername } = {}) {
  const text = (query ?? "").trim();

  if (!text) {
    return {
      results: [helpResult(botUsername)],
      cache_time: 300,
      button: { text: "Qanday ishlatiladi?", start_parameter: "help" },
    };
  }

  const { result, target, modern } = convert(text);
  const article = (id, message) => ({
    type: "article",
    id,
    title: TITLES[id],
    description: shorten(message),
    ...THUMB,
    input_message_content: { message_text: message },
  });

  const results = [article(target, result)];
  // Yangi alifbodagi variant faqat boshqacha bo'lsa: "Salom" yoki allaqachon
  // yangi alifboda yozilgan matnda takror chiqmasin.
  if (modern !== text && modern !== result) results.push(article("modern", modern));

  return { results, cache_time: 30 };
}
