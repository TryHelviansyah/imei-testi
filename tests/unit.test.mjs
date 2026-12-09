import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  analyzeImei,
  computeLuhnCheckDigit,
  formatImeiGroups,
  sanitizeImeiInput,
} from "../js/utils/imeiValidator.js";
import { buildWhatsAppUrl, escapeHtml, formatBytes } from "../js/utils/formatters.js";

test("sanitizeImeiInput strips non-digits and caps at 15 digits", () => {
  assert.equal(sanitizeImeiInput("35-3915-10-847291-3999"), "353915108472913");
  assert.equal(sanitizeImeiInput("abc123def"), "123");
});

test("computeLuhnCheckDigit & analyzeImei validate valid and invalid IMEIs accurately", () => {
  assert.equal(computeLuhnCheckDigit("35391510847291"), 3);

  const valid = analyzeImei("353915108472913");
  assert.equal(valid.isComplete, true);
  assert.equal(valid.isValid, true);
  assert.equal(valid.tac, "35391510");
  assert.equal(valid.snr, "847291");
  assert.equal(valid.rbi, "35");
  assert.equal(valid.actualCheckDigit, 3);

  const invalid = analyzeImei("353915108472919");
  assert.equal(invalid.isComplete, true);
  assert.equal(invalid.isValid, false);
  assert.equal(invalid.expectedCheckDigit, 3);
  assert.equal(invalid.actualCheckDigit, 9);

  const repeated = analyzeImei("111111111111111");
  assert.equal(repeated.isComplete, true);
  assert.equal(repeated.isValid, false);
});

test("formatImeiGroups formats digits into GSMA groups", () => {
  assert.equal(formatImeiGroups("353915108472913"), "35 391510 847291 3");
});

test("formatters escape HTML, format bytes, and build WhatsApp URLs", () => {
  assert.equal(escapeHtml('<script>"test"</script>'), "&lt;script&gt;&quot;test&quot;&lt;/script&gt;");
  assert.equal(formatBytes(0), "0 Bytes");
  assert.equal(formatBytes(1024), "1 KB");
  const waUrl = buildWhatsAppUrl("Halo KoneksiVibe");
  assert.match(waUrl, /^https:\/\/wa\.me\/6285838553220\?text=Halo%20KoneksiVibe$/);
});

test("local asset references in index.html and testi.html resolve on disk", () => {
  const root = path.resolve(import.meta.dirname, "..");
  for (const htmlFile of ["index.html", "testi.html"]) {
    const content = fs.readFileSync(path.join(root, htmlFile), "utf8");
    const matches = [...content.matchAll(/(?<![:\w])(?:src|href)=["']([^"'#]+)["']/g)];
    for (const [, target] of matches) {
      if (/^(https?:|data:|mailto:|tel:)/i.test(target)) continue;
      if (target.includes("{{")) continue;
      const resolved = path.join(root, target);
      assert.equal(fs.existsSync(resolved), true, `${htmlFile} references missing local asset: ${target}`);
    }
  }
});

test("sw.js CORE_ASSETS entries all exist on disk", () => {
  const root = path.resolve(import.meta.dirname, "..");
  const swContent = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const arrayMatch = swContent.match(/CORE_ASSETS\s*=\s*\[([\s\S]*?)\]/);
  assert.ok(arrayMatch, "CORE_ASSETS array not found in sw.js");
  const entries = [...arrayMatch[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(entries.length > 0);

  for (const entry of entries) {
    if (entry === "./") continue;
    const resolved = path.join(root, entry);
    assert.equal(fs.existsSync(resolved), true, `sw.js CORE_ASSETS missing file: ${entry}`);
  }
});
