// Opens the simulator in Chrome, runs named scenes with a fixed clock and saves pictures.
// node shot.mjs groundzero.html OUTDIR scene...
import { createRequire } from "module"; import fs from "fs";
const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright");
const [file, out, ...want] = process.argv.slice(2);
const [w, h] = (process.env.SIZE || "960x600").split("x").map(Number);
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage({ viewport: { width: w, height: h } });
p.on("console", m => { if (m.type() !== "log") if (!/ReadPixels/.test(m.text())) console.log("console", m.type(), m.text().slice(0, 600)); }); p.on("pageerror", x => console.log("ERR", String(x).slice(0, 1500)));
await p.goto("file://" + file, { waitUntil: "domcontentloaded" });
await p.waitForFunction(() => window.gz || /refused|needs|cannot/.test(document.getElementById("msg").textContent), null, { timeout: 90000 });
if (!await p.evaluate(() => !!window.gz)) { console.log(await p.textContent("#msg")); process.exit(1); }
await p.evaluate(() => gz.manual(true));
fs.mkdirSync(out, { recursive: true });
const go = (secs, dt = 1 / 30) => p.evaluate(([s, d]) => { const n = Math.round(s / d); const t = performance.now(); for (let i = 0; i < n; i++) gz.step(d, i > n - 3); return [performance.now() - t, [...gz.hud()].slice(0, 14).map(v => +v.toPrecision(4))]; }, [secs, dt]);
const snap = async n => { await p.screenshot({ path: `${out}/${n}.png` }); };
const send = (...a) => p.evaluate(a => gz.send(...a), a);
const list = v => (process.env.AT || v).split(",").map(Number);
const film = async (tag, ats) => { let t = await p.evaluate(() => gz.hud()[4]); for (const at of ats) { await go(at - t); t = at; await snap(tag + "_" + at); } };
const start = async () => { await p.evaluate(() => gz.launch()); await go(.034); };
const S = {
  async war() { await p.evaluate(() => gz.endWorld()); let t = 0; for (const at of list('4,13,24,34,50,75')) { await go(at - t); t = at; await snap('war_' + at); } },
  async marks() { for (const i of (process.env.MARK || "0,3,7,9").split(",")) { await p.evaluate(i => { document.getElementById("marksBtn").click(); document.querySelector(`#list [data-i="${i}"]`).click(); }, i); await go(3); await send(1, .1, -.12); await go(.3); await snap("mark_" + i); } },
  async kl() { await send(10, 3.162, 101.7117, 2000); await go(3); await start(); await film("kl", list("1,3,6")); },
  async after() { const [w, la, lo] = (process.env.NUKE || "5,51.5,-.12").split(",").map(Number); await p.evaluate(w => { gz.pickArm(w); gz.pickBurst(1); }, w); await send(10, la, lo, 2600); await go(3); await start(); await film("af", [1]); for (const h of [2, 12, 40]) { await send(12, h); await go(6, .1); await snap("after_" + h); } },
  async stand() { await p.evaluate(() => { gz.pickArm(2); }); await send(10, 48.86, 2.35, 5200); await go(4); await p.click("#stand"); await p.evaluate(() => gz.tap(-.35, -.35)); await go(.2); await snap("st_0"); await start(); await film("st", list("-1,.6,3,7,14,40")); },
  async many() { await p.evaluate(() => gz.mode("many")); const q = [[-.3, .3], [.1, .5], [.3, .1], [-.1, -.1], [.35, .55]]; for (let i = 0; i < 5; i++) { await p.evaluate(([i, u, v]) => { gz.pickArm(i + 3); gz.tap(u, v); }, [i, ...q[i]]); } await go(.2); await snap("many_0"); await start(); let t = 0; for (const at of [4, 7.6, 9, 11, 15]) { await go(at - t); t = at; await snap("many_" + at); } },
  async two() { await send(10, 40.71, -74, 2600); await go(3); await p.evaluate(() => gz.mode("two")); await go(.2); await snap("two_0"); await start(); await film("two", list("1,4,16,30")); },
  async sea() { await p.evaluate(() => { gz.pickArm(+3); gz.pickBurst(2); }); await send(10, 1.29, 103.85, 9000); await go(3); await start(); await film("sea", list("1,3,6,14,26,30")); },
  async space() { await p.evaluate(() => { gz.pickArm(5); gz.pickBurst(3); }); await send(10, 50, 10, 9000); await go(3); await start(); await film("sp", list("-1,.2,1.5,5,12")); },
  async past() { await p.evaluate(() => { document.getElementById("pastBtn").click(); }); await snap("past_0"); await p.evaluate(() => document.querySelector('#list [data-i="0"]').click()); await go(8.2); await film("past", [2, 26]); },
  async bands() { await go(.4); const r = await p.evaluate(() => gz.probe()); console.log(r.join("\n")); },
  async earth() { await go(.4); await snap("earth"); },
  async mid() { await send(10, 12, 20, 6e6); await go(2); await snap("mid1"); await send(10, 47, 10, 1.6e6); await go(3); await snap("mid2"); },
  async low() { await send(10, 46.6, 9.8, 24000); await go(4); await send(1, 0, -.14); await go(.2); await snap("alps"); },
  async city() { await send(10, 40.71, -74.0, 2600); await go(4); await snap("city1"); await send(2, -1.5, 0, 0); await go(2); await send(1, .2, -.15); await go(.2); console.log(await go(.2)); await snap("city2"); },
  async nuke() { const [k, la, lo, sky, surf] = (process.env.NUKE || "2,40.71,-74.0,0,0").split(",").map(Number); await send(4, k); await send(6, sky); await send(5, surf); await send(10, la, lo, 2600); await go(3); await send(7); let t = -6.5;
    for (const at of (process.env.AT || "-3,-.6,.15,1,2.8,4,7,14,22,34").split(",").map(Number)) { await go(at - t); t = at; console.log(at, JSON.stringify(await p.evaluate(() => [...gz.hud()].slice(0, 15).map(v => +v.toPrecision(4))))); await snap(`${process.env.TAG || "n"}_${at}`); }
    console.log(JSON.stringify((await p.evaluate(() => gz.report())).map(v => +v.toPrecision(4)))); },
};
for (const s of want) { const t = Date.now(); await S[s](); console.log(s, Date.now() - t, "ms"); }
await b.close();
