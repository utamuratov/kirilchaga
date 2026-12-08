import { test } from "node:test";
import assert from "node:assert/strict";
import { convert, buildInlineAnswer } from "../src/convert.js";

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

test("inline: bo'sh so'rov — natija yo'q, yordam tugmasi bor", () => {
  const a = buildInlineAnswer("   ");
  assert.deepEqual(a.results, []);
  assert.equal(a.button.start_parameter, "help");
});

test("inline: article natija, bosilganda kirillcha yuboriladi", () => {
  const a = buildInlineAnswer("salom dunyo");
  assert.equal(a.results.length, 1);
  const r = a.results[0];
  assert.equal(r.type, "article");
  assert.equal(r.title, "Кириллча");
  assert.equal(r.input_message_content.message_text, "салом дунё");
});
