import { EUR_LABELS, USD_LABELS, PLN_LABELS, findPair, findPairByValue } from "./parser.mjs";
import assert from "node:assert";
const lb = "Currency\tBuy\tSell\nEuro\nEUR\t143.57\t144.68\t-\nUnited State dollar\nUSD\t132.93\t133.96\t−0.05%\nPolish zloty\nPLN\t34.414\t34.803\t0.18%";
assert.deepStrictEqual(findPair(lb, EUR_LABELS, 144, 0.04), [143.57, 144.68]);
assert.deepStrictEqual(findPair(lb, USD_LABELS, 133, 0.04), [132.93, 133.96]);
assert.deepStrictEqual(findPair(lb, PLN_LABELS, 34.6, 0.04), [34.414, 34.803]);
const fx = "Aktualny kurs EUR/PLN\nPara walutowa\nSPRZEDAJ\n4,2312\nKUP\n4,2598";
assert.deepStrictEqual(findPair(fx, EUR_LABELS, 4.245, 0.04), [4.2312, 4.2598]);
const arion = "Buy\tSell\n144.55\t145.52\t-0.12\n175.07\t176.30\n34.41\t34.80";
assert.deepStrictEqual(findPairByValue(arion, 145, 0.03), [144.55, 145.52]);
assert.deepStrictEqual(findPair("Visa\nPLN\t34.71", PLN_LABELS, 34.6, 0.04, 1), [34.71, 34.71]);
console.log("parser tests OK");
import { labels } from "./parser.mjs";
const multi = "Currency\tBuy\tSell\nEUR\t143.57\t144.68\nGBP\t163.10\t164.20\nNOK\t12.41\t12.52\nSEK\t11.88\t12.01\nJPY\t0.8811\t0.8901";
assert.deepStrictEqual(findPair(multi, labels("GBP"), 163.8, 0.04), [163.1, 164.2]);
assert.deepStrictEqual(findPair(multi, labels("NOK"), 12.5, 0.04), [12.41, 12.52]);
assert.deepStrictEqual(findPair(multi, labels("SEK"), 12.0, 0.04), [11.88, 12.01]);
assert.deepStrictEqual(findPair(multi, labels("JPY"), 0.885, 0.04), [0.8811, 0.8901]);
assert.strictEqual(findPair(multi, labels("UAH"), 2.78, 0.04), null);
console.log("multi-currency tests OK");
import { snapshot, addDay, shouldSave, wiseModel, problems, persistent } from "./history.mjs";
{
  const out = { banks: { landsbankinn: { rates: { EUR: [143.5, 144.7], PLN: [34.4, 34.8] } } }, nbp: { EUR: 4.45, ISK: 0.0325, XDR: 5 },
    alior: { eur: [4.43, 4.47] }, ua: { monobank: { eur: [49.3, 50] } } };
  const s = snapshot(out, ["EUR", "PLN"]);
  assert.deepStrictEqual(s.banks, { landsbankinn: { EUR: 144.7, PLN: 34.8 } });
  assert.deepStrictEqual(s.nbp, { EUR: 4.45, ISK: 0.0325 });
  assert.deepStrictEqual(s.alior, { eur: 4.43 });
  let h = addDay({ days: [{ d: "2026-11-23", banks: {} }] }, "2026-11-24", s);
  h = addDay(h, "2026-11-24", s);
  assert.strictEqual(h.days.length, 2);
  assert.strictEqual(shouldSave(1000, "2026-11-24", "2026-11-24", 1000 + 10 * 60000), false);
  assert.strictEqual(shouldSave(1000, "2026-11-23", "2026-11-24", 1001), true);
  const m = wiseModel({ amount: 1000, rate: 4.4597, fee: 6.2 }, { amount: 200, rate: 4.4597, fee: 1.8 });
  assert.deepStrictEqual(m, { rate: 4.4597, pct: 0.55, fixed: 0.7 });
  assert.deepStrictEqual(problems({ banks: {}, alior: {}, ua: {}, wise: {}, tax: {}, taxno: {}, taxse: {}, taxdk: {}, no: { dnb: { rates: {} } } }, ["arion"]), ["bank:arion", "alior", "monobank", "privatbank", "wise", "no:dnb"]);
  assert.deepStrictEqual(persistent(["alior", "wise"], ["wise"]), ["wise"]);
  console.log("history tests OK");
}

// extra sources: SpareBank 1 PDF text and the sanity filter
{
  const { parseSb1, sane } = await import("./extra.mjs");
  const t = "LAND VALUTA MIDTKURS Kjøp Salg Kjøp Salg\nUSA 1 USD 10,8154 10,7774 10,8534 10,4654 11,1654\nEURO 1 EUR 11,6797 11,6367 11,7227 11,2297 12,1297\nSVERIGE 100 SEK 107,10 106,70 107,50 103,00 111,00\n";
  const r = parseSb1(t);
  assert.deepStrictEqual(r.EUR, [11.6367, 11.7227]);
  assert.deepStrictEqual(r.SEK, [1.067, 1.075]);
  assert.deepStrictEqual(sane({ EUR: [11.6, 11.7], USD: [5, 6] }, { EUR: 11.65, USD: 10.8 }), { EUR: [11.6, 11.7] });
  console.log("extra tests OK");
}
import { parseNordeaFi } from "./extra.mjs";
{
  const dat = "VK0100020261224190000Listakurssit 24.12.26 19:00\nVK01001199901010730000001EUREUR00000100000000000010000000000001000000000000000000000000000000000+K000000000K\n" +
    "VK01001202612241900000001PLNEUR00000442390000000045398000000004308000000000000000000000000000000+K000000000K\n" +
    "VK01001201101011123110001EEKEUR00001564660000000156466000000015646600000000000000000000000000000+K120110101E";
  const r = parseNordeaFi(dat, new Date("2026-12-25T10:00:00Z"));
  assert.deepStrictEqual(Object.keys(r), ["PLN"]);
  assert.ok(Math.abs(r.PLN[0] - 1 / 4.5398) < 1e-7 && Math.abs(r.PLN[1] - 1 / 4.308) < 1e-7);
  console.log("nordea fi tests OK");
}
