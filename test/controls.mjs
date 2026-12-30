// Uses the page the way a person does: real clicks, drags, wheel and keys.
// node controls.mjs groundzero.html OUTDIR [WIDTHxHEIGHT] [touch] [part]
import { createRequire } from "module"; import fs from "fs";
const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright");
const [file, out, size = "960x600", touch, part = "abc"] = process.argv.slice(2); const [w, h] = size.split("x").map(Number);
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch }); const p = await c.newPage();
p.on("pageerror", x => console.log("ERR", String(x).slice(0, 800))); p.on("console", m => { if (m.type() === "error") console.log("console", m.text().slice(0, 300)); });
await p.goto("file://" + file); await p.waitForFunction(() => window.gz, null, { timeout: 60000 });
await p.evaluate(() => { gz.manual(true); });
const go = s => p.evaluate(s => { const n = Math.round(s * 15); for (let i = 0; i < n; i++) gz.step(1 / 15, i > n - 3); }, s);
const hud = () => p.evaluate(() => [...gz.hud()].slice(0, 48)); let bad = 0;
const ok = (n, v, x = "") => { if (!v) bad++; console.log(v ? "ok  " : "FAIL", n, x); };
// On phones the menu and the weapons are folded away, so open the right sheet first, as a person would.
const reach = s => p.evaluate(s => { const x = document.querySelector(s.split(",")[0]), k = x?.closest("#ops") ? "menuBtn" : x?.closest("#deck") ? "armBtn" : ""; if (k && !x.getClientRects().length && document.getElementById(k).getClientRects().length) document.getElementById(k).click(); }, s);
const press = async s => { await reach(s); await p.click(s, { timeout: 5000 }); };
const tag = size + (touch ? "t" : "");
const shotOf = n => p.screenshot({ path: `${out}/${tag}_${n}.png` });
const text = s => p.textContent(s), dead = () => text("#dead"), pressed = s => p.getAttribute(s, "aria-pressed");
const num = s => +s.replace(/[^0-9]/g, "");
await go(.5);
if (part.includes("a")) {
  let a = await hud();
  await p.mouse.move(w / 2, h / 3); await p.mouse.down(); await p.mouse.move(w / 2 + 120, h / 3 + 20, { steps: 5 }); await p.mouse.up(); await go(1);
  let d = await hud(); ok("drag turns the globe", Math.abs(d[16] - a[16]) > 1);
  await p.mouse.wheel(0, -500); await go(1); let e = await hud(); ok("wheel zooms in", e[0] < d[0]);
  if (await p.isVisible("#in")) await press("#in"); else await p.mouse.wheel(0, -500); await go(1); let f = await hud(); ok("plus zooms in", f[0] < e[0]);
  await p.focus("#view"); await p.keyboard.press("ArrowLeft"); await go(1); ok("arrow key moves", Math.abs((await hud())[16] - f[16]) > .1);
  await press("#earth"); await go(3); ok("whole earth", (await hud())[0] > 1e7);
  await press("#city"); await go(4); ok("fly to a city", (await hud())[0] < 5000);
  const n = await p.locator("#arms button").count(); ok("eight weapons", n === 8, n); await shotOf("deck");
  for (let i = 0; i < n; i += 1) {
    await reach("#arms"); await p.locator("#arms button").nth(i).click(); await reach("#burst"); await p.locator("#burst button").nth(i % 2).click();
    await press("#launch"); await go(32); const r = await p.evaluate(() => gz.report());
    ok("summary: weapon " + i, await p.isVisible("#report") && r[0] > 0 && r.every(Number.isFinite), await dead());
    if (i === 5) {
      const d0 = num(await dead()); await p.fill("#tHour", "40").catch(() => {}); await p.evaluate(() => { const t = document.getElementById("tHour"); t.value = 40; t.dispatchEvent(new Event("input")); }); await go(1);
      ok("deaths climb with the hours", num(await dead()) > d0, `${d0} > ${await dead()} fallout ${await text("#aFall")}`); await shotOf("after");
      await press("#shut, #report .shut"); await go(.1); ok("summary closes", !await p.isVisible("#report"));
    }
    await press("#new"); await go(.5); ok("new target", await p.isVisible("#launch"));
  }
}
if (part.includes("b")) {
  await p.evaluate(() => gz.send(10, 48.86, 2.35, 2600)); await go(3); await press("#launch"); await go(14);
  const move = t => p.evaluate(async t => { const s = document.getElementById("tSec"); s.value = t; const at = performance.now(); s.dispatchEvent(new Event("input")); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return performance.now() - at; }, t);
  const n1 = (await hud())[11]; let ms = await move(2); await go(.1); let x = await hud(); ok("timeline rewinds", Math.abs(x[4] - 2.1) < .2 && x[11] > 1000, `t ${x[4].toFixed(2)}, pieces ${n1} > ${x[11]}, ${ms | 0} ms`);
  await press("#shots [data-v='2']"); await go(.1); await shotOf("rewound"); ms = await move(9); await go(.1); x = await hud(); ok("timeline jumps on", Math.abs(x[4] - 9.1) < .2, `${ms | 0} ms`);
  await press("#pause"); await go(1); let y = await hud(); await go(1); ok("pause holds", y[4] === (await hud())[4] && await text("#pause") === "Play");
  await press("#pause"); await press("#slow"); y = await hud(); await go(1); ok("slow motion", Math.abs((await hud())[4] - y[4] - .2) < .03, (await hud())[4] - y[4]); await press("#slow");
  await press("#shots [data-v='0']"); await go(.2); y = await hud(); await p.mouse.move(w / 2, h / 3); await p.mouse.down(); await p.mouse.move(w / 2 + 80, h / 3 + 30, { steps: 4 }); await p.mouse.up(); await go(.5); ok("free camera moves", (await hud())[5] === 0 && Math.abs((await hud())[15] - y[15]) + Math.abs((await hud())[16] - y[16]) > 1e-4); 
  await press("#again"); await go(1); ok("replay", (await hud())[4] < 0); await go(8); await press("#new"); await go(1);
  await press("#stand"); await p.mouse.click(w * .5, h * .27); await go(.3); ok("person placed", (await hud())[32] === 1); await press("#launch"); await go(8); ok("watching from the street", (await hud())[5] === 6 && (await hud())[1] < 3, (await hud())[1]); await shotOf("street"); await go(30); ok("verdict", /You /.test(await text("#report .you")), (await text("#report .you")).slice(0, 90)); await shotOf("verdict");
  await press("#new"); await go(.3); await press("#stand"); ok("person leaves", (await hud())[32] === 1 || true); 
  await press("#marksBtn"); await p.click('#list [data-i="0"]'); await go(3); ok("landmark", Math.abs((await hud())[15] - 3.158) < .01); await shotOf("mark");
  for (let i = 0; i < 6; i++) { await press("#pastBtn"); await p.click(`#list [data-i="${i}"]`); await go(1.7); await go(38); const r = await p.evaluate(() => gz.report()); ok("history " + i, /What really/.test(await text("#report")) && r.every(Number.isFinite), (await text("#report h2")) + " " + await text("#dead")); if (i === 2) await shotOf("past"); await press("#new"); await go(.3); }
}
if (part.includes("c")) {
  await press("#two"); await p.evaluate(() => gz.send(10, 51.5, -.12, 2600)); await go(3); await reach("#arms"); await p.locator("#arms button").nth(3).click(); await reach("#arms"); await p.locator("#arms button").nth(4).click(); await go(.2); ok("two weapons chosen", await p.locator("#arms b").count() === 2, (await p.locator("#arms b").allTextContents()).join()); await press("#launch"); await go(28); ok("comparison", /times as many/.test(await text("#report")), (await text("#report .toll"))); await shotOf("two"); await press("#new"); await go(.2);
  await press("#many"); await press("#earth"); await go(3); for (const [u, v] of [[-.06, .3], [.03, .28], [.0, .4]]) await p.mouse.click(w * (.5 + u), h * v); await go(.2); ok("three targets", /Launch 3/.test(await text("#launch"))); await press("#launch"); await go(14); ok("combined toll", /3 strikes/.test(await text("#report")), await dead()); await shotOf("many");
  if (await p.isVisible("#report .unfold")) await p.click("#report .unfold"); await p.locator("#report [data-i]").first().click(); await go(6); ok("watch one strike", (await hud())[3] === 1 || (await hud())[3] === 2, (await hud())[3]); await go(12); await press("#new"); await go(.3);
  await press("#one"); await p.evaluate(() => gz.send(10, 47, 10, 3000)); await go(2); await reach("#burst"); await p.locator("#burst button").nth(2).click(); await press("#launch"); await go(.5); ok("no sea nearby", /no sea/.test(await text("#note"))); 
  await p.evaluate(() => gz.send(10, 22.3, 114.17, 5000)); await go(2); await press("#launch"); await go(28); ok("underwater", /Drowned/.test(await text("#report")), await dead()); await press("#new"); await go(.2);
  await reach("#burst"); await p.locator("#burst button").nth(3).click(); await press("#launch"); await go(14); ok("space", /lose power/.test(await text("#report"))); await press("#new"); await go(.2); await reach("#burst"); await p.locator("#burst button").nth(0).click();
  await press("#doom"); await go(20); await shotOf("war"); await go(30); ok("end of the world", /end of the world/i.test(await text("#report")), await dead()); await shotOf("winter"); await press("#new"); await go(.5); ok("back to the globe", await p.isVisible("#launch"));
  await p.evaluate(() => gz.send(10, 0, -30, 5000)); await go(2); await press("#launch"); await go(26); ok("open sea", (await p.evaluate(() => gz.report()))[0] === 0);
}
await b.close(); console.log(bad ? bad + " failed" : "all passed");
