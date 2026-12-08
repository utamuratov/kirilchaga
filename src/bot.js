// Kirilchaga — Telegram inline bot.
// Istalgan chatda: @bot_username <lotin matn>  →  popupda kirillcha variant,
// bosilsa shu matn xabar bo'lib yuboriladi.
// Tashqi kutubxonasiz: Telegram Bot API + long polling (Node 18+ fetch).

import { buildInlineAnswer, convert } from "./convert.js";
import { createRateLimiter } from "./rateLimit.js";

const TOKEN = process.env.BOT_TOKEN;
if (!TOKEN) {
  console.error("BOT_TOKEN topilmadi. .env faylida BOT_TOKEN=... ni yozing.");
  process.exit(1);
}

const API = `https://api.telegram.org/bot${TOKEN}`;
const POLL_TIMEOUT_S = 50; // getUpdates long polling
const REQUEST_TIMEOUT_MS = 10_000; // boshqa barcha so'rovlar

// To'xtatish signali (SIGINT/SIGTERM) — barcha so'rovlarni darhol bekor qiladi.
const shutdown = new AbortController();

// Har bir so'rovning vaqt chegarasi bor: tarmoq "osilib" qolsa, so'rov abadiy kutmaydi.
async function call(method, params = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
  const res = await fetch(`${API}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
    signal: AbortSignal.any([shutdown.signal, AbortSignal.timeout(timeoutMs)]),
  });
  const data = await res.json();
  if (!data.ok) {
    const err = new Error(`${method}: ${data.error_code} ${data.description}`);
    err.code = data.error_code;
    err.retryAfter = data.parameters?.retry_after;
    throw err;
  }
  return data.result;
}

let me;

function helpText() {
  const u = me ? `@${me.username}` : "@bot";
  return [
    "Salom! Men o'zbek matnini lotinchadan kirillchaga va kirillchadan lotinchaga o'giraman. Qaysi yozuvda yozganingizni o'zim aniqlayman.",
    "",
    "<b>1. Istalgan chatda</b>",
    "Xabar yozish joyiga meni chaqiring:",
    `<code>${u} Assalomu alaykum!</code>`,
    "",
    "Yoki kirillchada:",
    `<code>${u} Ассалому алайкум!</code>`,
    "",
    "Ochilgan popupdagi variantni bossangiz, o'girilgan matn xabar bo'lib ketadi.",
    "",
    "<b>2. Shu chatda</b>",
    "Menga istalgan matnni yuboring: lotincha bo'lsa kirillchaga, kirillcha bo'lsa lotinchaga o'girib qaytaraman. Uzun matnlar uchun qulay.",
    "",
    "<b>Bilib qo'ying</b>",
    "• Popupda yangi lotin alifbosidagi (Ö, Ğ, Ş, Ç) variant ham chiqadi.",
    "• Havolalar, @username va email o'zgarmaydi.",
    "• kompyuter, oktabr, sirk kabi o'zlashma so'zlar ham to'g'ri yoziladi.",
    "• Popupda matn 256 belgigacha. Uzunroq matnni shu yerga yuboring.",
  ].join("\n");
}

const shareKeyboard = {
  inline_keyboard: [[{ text: "Chatda sinab ko'rish", switch_inline_query: "" }]],
};

async function handleInlineQuery(q) {
  await call("answerInlineQuery", {
    inline_query_id: q.id,
    ...buildInlineAnswer(q.query, { botUsername: me?.username }),
  });
}

// Shaxsiy chat: bitta foydalanuvchi ketma-ket 5 ta, keyin soniyasiga 1 ta xabar.
// Ortiqchasi jimgina tashlanadi — spam boshqalarning javoblarini sekinlashtirmasin.
const dmLimiter = createRateLimiter({ capacity: 5, refillPerSec: 1 });

async function handleMessage(msg) {
  // Faqat shaxsiy chat: guruhlarda bot inline orqali ishlatiladi.
  if (msg.chat.type !== "private" || typeof msg.text !== "string") return;
  // Botning o'z popupidan yuborilgan xabar («via @bot») — uni qayta o'girish ma'nosiz.
  if (msg.via_bot && msg.via_bot.id === me?.id) return;
  if (!dmLimiter.allow(msg.from?.id ?? msg.chat.id)) return;

  // Har qanday komanda (/start, /help, noma'lum /...) — o'girilmaydi, yo'riqnoma ko'rsatiladi.
  if (msg.text.startsWith("/")) {
    await call("sendMessage", {
      chat_id: msg.chat.id,
      text: helpText(),
      parse_mode: "HTML", // <code> — bosilganda nusxalanadi. Matn statik, username faqat [A-Za-z0-9_]
      reply_markup: shareKeyboard,
    });
    return;
  }

  const { result } = convert(msg.text);
  await call("sendMessage", {
    chat_id: msg.chat.id,
    text: result,
    reply_parameters: { message_id: msg.message_id, allow_sending_without_reply: true },
  });
}

async function handleUpdate(u) {
  try {
    if (u.inline_query) await handleInlineQuery(u.inline_query);
    else if (u.message) await handleMessage(u.message);
  } catch (e) {
    // Eskirgan inline so'rov (foydalanuvchi yozishda davom etgan) — oddiy holat.
    if (!/query is too old|QUERY_ID_INVALID/.test(e.message)) {
      console.error("Update xatosi:", e.message);
    }
  }
}

let running = true;
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    console.log("\nTo'xtatilmoqda...");
    running = false;
    shutdown.abort();
    dmLimiter.stop();
  });
}

async function main() {
  me = await call("getMe");
  if (!me.supports_inline_queries) {
    console.warn(
      "⚠ Inline rejim yoqilmagan! @BotFather → /setinline → botni tanlang → placeholder yozing."
    );
  }
  await call("setMyCommands", {
    commands: [{ command: "help", description: "Qanday ishlatiladi" }],
  });
  console.log(`@${me.username} ishga tushdi.`);

  let offset = 0;
  while (running) {
    try {
      const updates = await call(
        "getUpdates",
        { offset, timeout: POLL_TIMEOUT_S, allowed_updates: ["inline_query", "message"] },
        (POLL_TIMEOUT_S + 10) * 1000 // Telegram 50s ushlab turadi, +10s zaxira
      );
      for (const u of updates) {
        offset = u.update_id + 1;
        handleUpdate(u); // parallel: inline javoblar tez qaytishi kerak
      }
    } catch (e) {
      if (!running) break;
      const wait = e.retryAfter ? e.retryAfter * 1000 : 3000;
      console.error(`getUpdates xatosi: ${e.message}. ${wait / 1000}s dan keyin qayta.`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
}

main().catch((e) => {
  console.error("Ishga tushmadi:", e.message);
  process.exit(1);
});
