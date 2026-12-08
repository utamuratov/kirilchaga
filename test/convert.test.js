import { test } from "node:test";
import assert from "node:assert/strict";
import { convert, buildInlineAnswer, LOGO_URL } from "../src/convert.js";

test("lotin → kirill", () => {
  assert.equal(convert("Assalomu alaykum").result, "Ассалому алайкум");
  assert.equal(convert("O'zbekiston").result, "Ўзбекистон");
  assert.equal(convert("yo'q, g'alaba").result, "йўқ, ғалаба");
  assert.equal(convert("eshik, shahar, choy").result, "эшик, шаҳар, чой");
  assert.equal(convert("Oʻzbekiston").result, "Ўзбекистон"); // ʻ apostrof
});

test("kirill → lotin (avtomatik)", () => {
  const r = convert("Ассалому алайкум, яхшимисиз?");
  assert.equal(r.target, "latin");
  assert.equal(r.result, "Assalomu alaykum, yaxshimisiz?");
});

const lat = (s) => convert(s).result;

test("istisnolar: oy nomlari", () => {
  assert.equal(lat("1-sentabr"), "1-сентябрь");
  assert.equal(lat("oktabrda"), "октябрьда");
  assert.equal(lat("Oktyabr"), "Октябрь");
  assert.equal(lat("YANVAR"), "ЯНВАРЬ");
  assert.equal(lat("dekabr, noyabr"), "декабрь, ноябрь");
});

test("istisnolar: ь / ъ", () => {
  assert.equal(lat("kompyuterlar"), "компьютерлар");
  assert.equal(lat("Kompyuter"), "Компьютер");
  assert.equal(lat("obyekt, subyekt, podyezd"), "объект, субъект, подъезд");
  assert.equal(lat("pavilyon, medalyon, medal"), "павильон, медальон, медаль");
  assert.equal(lat("filmlar"), "фильмлар");
  assert.equal(lat("gil'otina"), "гильотина");
});

test("istisnolar: ц", () => {
  assert.equal(lat("sirkda"), "циркда");
  assert.equal(lat("sirka"), "сирка"); // STRICT: unli keldi — istisno emas
  assert.equal(lat("markaziy sentr"), "марказий центр");
  assert.equal(lat("konsert, prosent, litsey"), "концерт, процент, лицей");
});

test("umumiy qoidalar: -nsiya/-ksiya, -yev", () => {
  assert.equal(lat("stansiya, funksiya, Fransiya"), "станция, функция, Франция");
  assert.equal(lat("pensiya, Rossiya, versiya"), "пенсия, Россия, версия");
  assert.equal(lat("Vasilyev"), "Васильев");
});

test("o'zbekcha so'zlar buzilmaydi", () => {
  assert.equal(lat("dunyo, Ilyos, Kiyev"), "дунё, Илёс, Киев");
  assert.equal(lat("aktyor, yo'q, kelyapti"), "актёр, йўқ, келяпти");
});

test("kirill → lotin istisnolar", () => {
  assert.equal(lat("Сентябрь ва октябрь ойлари"), "Sentabr va oktabr oylari");
  assert.equal(lat("павильон, бульон, компьютер"), "pavilyon, bulyon, kompyuter");
  assert.equal(lat("объект, Васильев"), "obyekt, Vasilyev");
});

test("inline: bo'sh so'rov — yo'riqnoma, misol va logo", () => {
  const a = buildInlineAnswer("   ", { botUsername: "kirilchaga_bot" });
  assert.equal(a.results.length, 1);
  const r = a.results[0];
  assert.equal(r.id, "help");
  assert.match(r.description, /Misol:/);
  assert.equal(r.thumbnail_url, LOGO_URL);
  assert.match(r.input_message_content.message_text, /@kirilchaga_bot Assalomu alaykum!/);
  assert.equal(a.button.start_parameter, "help");
});

test("inline: article natija, bosilganda kirillcha yuboriladi", () => {
  const a = buildInlineAnswer("salom dunyo");
  assert.equal(a.results.length, 1);
  const r = a.results[0];
  assert.equal(r.type, "article");
  assert.equal(r.title, "Кириллчага ўгириш");
  assert.equal(r.description, "салом дунё");
  assert.equal(r.thumbnail_url, LOGO_URL);
  assert.equal(r.input_message_content.message_text, "салом дунё");
});

test("inline: kirillcha matn → lotincha variant", () => {
  const r = buildInlineAnswer("Салом дунё").results[0];
  assert.equal(r.title, "Lotinchaga o'girish");
  assert.equal(r.input_message_content.message_text, "Salom dunyo");
});
