import { test } from "node:test";
import assert from "node:assert/strict";
import { toNewLatin, toLatin, toCyrillic } from "../src/transliterate.js";
import { convert, buildInlineAnswer } from "../src/convert.js";

test("eski lotin → yangi alifbo", () => {
  assert.equal(
    toNewLatin("O'zbekiston g'alaba qozondi, shahar choy"),
    "Özbekiston ğalaba qozondi, şahar çoy"
  );
  assert.equal(toNewLatin("Oʻzbekiston, Gʻafur, oʻgʻil"), "Özbekiston, Ğafur, öğil");
  assert.equal(toNewLatin("SHAHAR, Shahar, CHOY"), "ŞAHAR, Şahar, ÇOY");
  assert.equal(toNewLatin("Is'hoq"), "Ishoq"); // ajratuvchi apostrof endi kerak emas
  assert.equal(toNewLatin("ta'lim, ma'no"), "ta'lim, ma'no"); // tutuq belgisi qoladi
});

test("kirill → yangi alifbo", () => {
  assert.equal(
    toLatin("Ўзбекистон, шаҳар, чой, ғалаба, Исҳоқ", { modern: true }),
    "Özbekiston, şahar, çoy, ğalaba, Ishoq"
  );
  assert.equal(toLatin("ШАҲАР", { modern: true }), "ŞAHAR");
  assert.equal(toLatin("Сентябрь, Ильич", { modern: true }), "Sentabr, Il'iç");
});

test("eski lotin: Исҳоқ → Is'hoq (ш bilan adashmasin)", () => {
  assert.equal(toLatin("Исҳоқ, Мусҳаф"), "Is'hoq, Mus'haf");
  assert.equal(toLatin("шаҳар"), "shahar");
});

test("yangi alifbodagi matn kirillchaga o'giriladi", () => {
  assert.equal(toCyrillic("Özbekiston şahar çoy ğalaba"), "Ўзбекистон шаҳар чой ғалаба");
  assert.equal(convert("Şahar").target, "cyrillic");
});

test("popup: lotin → kirill + yangi alifbo", () => {
  const r = buildInlineAnswer("O'zbekiston shahri").results;
  assert.deepEqual(
    r.map((x) => [x.id, x.input_message_content.message_text]),
    [
      ["cyrillic", "Ўзбекистон шаҳри"],
      ["modern", "Özbekiston şahri"],
    ]
  );
});

test("popup: kirill → eski lotin + yangi alifbo", () => {
  const r = buildInlineAnswer("Ўзбекистон шаҳри").results;
  assert.deepEqual(
    r.map((x) => [x.id, x.input_message_content.message_text]),
    [
      ["latin", "O'zbekiston shahri"],
      ["modern", "Özbekiston şahri"],
    ]
  );
});

test("popup: yangi alifbo varianti farq qilmasa chiqmaydi", () => {
  assert.equal(buildInlineAnswer("Salom").results.length, 1);
  assert.equal(buildInlineAnswer("Özbekiston").results.length, 1); // allaqachon yangi alifboda
});

test("popup: username yangi alifboda ham o'zgarmaydi", () => {
  const r = buildInlineAnswer("@kirilchagabot shahar").results;
  assert.equal(r[1].input_message_content.message_text, "@kirilchagabot şahar");
});
