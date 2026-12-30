// Runs the page taken out of the finished APK with no network, on phone and tablet screens.
import { createRequire } from "module"; const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright");
const [page, out, size, name] = process.argv.slice(2), [w, h] = size.split("x").map(Number);
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, offline: true }), p = await c.newPage(); let bad = 0;
const ok = (n, v, x = "") => { if (!v) bad++; console.log(size, v ? "ok  " : "FAIL", n, x); };
p.on("pageerror", e => { bad++; console.log("ERR", String(e).slice(0, 300)); }); p.on("request", r => { if (/^http/.test(r.url())) { bad++; console.log("network request", r.url().slice(0, 100)); } });
await p.goto("file://" + page); await p.waitForFunction(() => window.gz, null, { timeout: 60000 }); await p.evaluate(() => gz.manual(true));
const go = s => p.evaluate(s => { const n = Math.round(s * 15); for (let i = 0; i < n; i++) gz.step(1 / 15, i > n - 3); }, s), back = () => p.evaluate(() => appBack()), md = () => p.evaluate(() => gz.hud()[3]);
const wait = () => go(.3);
const pic = n => p.screenshot({ path: `${out}/${size}_${n}.png` }), off = () => p.evaluate(() => [...document.querySelectorAll("button,input")].filter(e => e.offsetParent && !e.closest("#report,#list,#arms")).filter(e => { const r = e.getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; }).map(e => e.id || e.textContent));
const hit = () => p.evaluate(() => [...document.querySelectorAll("#dock button,#ops button,#deck button,#film button")].filter(e => e.offsetParent && !e.disabled).filter(e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !e.contains(t); }).map(e => e.id || e.textContent));
await go(.5); ok("back on the globe leaves the app", await back() === false);
ok("fonts packed in", await p.evaluate(async () => { await document.fonts.ready; return ["Saira Condensed", "Saira Semi Condensed", "Saira Stencil One"].every(f => [...document.fonts].some(x => x.family.includes(f) && x.status === "loaded")); }));
let o = await off(); ok("controls on screen", !o.length, o); o = await hit(); ok("controls not covered", !o.length, o); await pic("globe");
ok("touch wording", /Tap/.test(await p.textContent("#tip")) && !/[Cc]lick|[Ss]croll/.test(await p.textContent("#tip")), await p.textContent("#tip"));
{ const t = await c.newCDPSession(p), y = h / 3, x = w / 2, f = d => [{ x: x - d, y, id: 0 }, { x: x + d, y, id: 1 }], z = await p.evaluate(() => gz.hud()[0]);
  const s = (type, touchPoints) => t.send("Input.dispatchTouchEvent", { type, touchPoints }); await s("touchStart", f(15)); for (let i = 1; i < 9; i++) await s("touchMove", f(15 + i * 7)); await s("touchEnd", []); await go(1);
  const n = await p.evaluate(() => gz.hud()[0]); ok("pinching zooms in", n < z * .8, `${Math.round(z / 1e3)} to ${Math.round(n / 1e3)} km`); }
if (await p.isVisible("#dock")) {
  const free = await p.evaluate(() => { let n = 0, all = 0; for (let x = 5; x < innerWidth; x += 10) for (let y = 5; y < innerHeight; y += 10) { all++; if (document.elementFromPoint(x, y)?.id === "view") n++; } return Math.round(100 * n / all); }); ok("world fills the screen", free > 75, free + "% clear");
  await p.tap("#armBtn"); ok("weapons open", await p.isVisible("#deck")); o = await hit(); ok("weapons not covered", !o.length, o); await pic("arms"); await p.touchscreen.tap(w / 4, 90); ok("tapping the world folds them and sets no target", !await p.isVisible("#deck") && !await p.evaluate(() => gz.hud()[17]));
  await p.tap("#menuBtn"); o = await hit(); ok("menu opens, not covered", await p.isVisible("#ops") && !o.length, o); await pic("menu"); ok("back closes the menu", await back() && !await p.isVisible("#ops")); await p.tap("#menuBtn"); }
await p.tap("#marksBtn"); ok("list opens", await p.isVisible("#list")); await pic("list"); ok("back closes the list", await back() && !await p.isVisible("#list"));
const menu = async () => { if (await p.isVisible("#menuBtn")) await p.tap("#menuBtn"); }; await menu(); await p.tap("#city"); await go(4); await pic("target"); await go(4); await p.tap("#launch"); await go(1); ok("back ignored while the bomb falls", await back() && await md() !== 0, await md()); await go(12); await pic("burst"); o = await off(); ok("film controls on screen", !o.length, o); o = await hit(); ok("film controls not covered", !o.length, o);
await go(20); ok("summary opens", await p.isVisible("#report")); await pic("summary"); if (await p.isVisible(".unfold")) { await p.tap(".unfold"); await pic("details"); ok("back folds the summary first", await back() && await p.isVisible("#report.brief")); } ok("back returns to the target", await back() && (await wait(), await md() === 0) && !await p.isVisible("#report"));
await menu(); await p.tap("#doom"); await go(2); ok("war starts", await md() === 5); await go(4); await pic("war"); await go(50); await pic("winter"); await back(); await wait(); ok("back leaves the war", await md() === 0);
await p.setViewportSize({ width: h, height: w }); await p.evaluate(() => new Promise(r => setTimeout(r, 300))); await go(.3); ok("rotating keeps it running", await p.evaluate(() => { const v = document.getElementById("view"); return Math.abs(v.width / v.height - innerWidth / innerHeight) < .05; }));
{ const lose = async () => { await p.evaluate(() => { window.old = 1; document.getElementById("view").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext(); }); };
  await lose(); await p.waitForFunction(() => window.gz && !window.old, null, { timeout: 30000 }).catch(() => {}); ok("starts again after losing the graphics", await p.evaluate(() => !window.old && !!window.gz));
  await lose(); await p.waitForTimeout(2500); ok("does not loop", await p.evaluate(() => !!window.old) && /twice/.test(await p.textContent("#msg"))); }
console.log(size, bad ? bad + " failed" : "all passed"); await b.close();
