// Runs on the real clock, listens to the sound output, and reports frames per second.
import { createRequire } from "module";
const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright");
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage({ viewport: { width: 800, height: 640 } }); p.on("pageerror", x => console.log("ERR", x));
await p.addInitScript(() => { const c = AudioNode.prototype.connect; window.taps = []; AudioNode.prototype.connect = function (d, ...r) { if (d instanceof AudioDestinationNode) { const a = this.context.createAnalyser(); a.fftSize = 32768; c.call(this, a); window.taps.push(a); } return c.call(this, d, ...r); }; });
await p.goto("file://" + process.argv[2]); await p.waitForFunction(() => window.gz, null, { timeout: 60000 });
const lvl = () => p.evaluate(() => { const a = taps[0]; if (!a) return "no sound"; const f = new Float32Array(32768); a.getFloatTimeDomainData(f); let m = 0, s = 0; for (const v of f) { m = Math.max(m, Math.abs(v)); s += v * v; } return "peak " + m.toFixed(3) + " rms " + Math.sqrt(s / f.length).toFixed(4); });
await p.click("#sound"); await p.waitForTimeout(6000); console.log("music", await lvl());
await p.evaluate(() => gz.send(10, 51.5, -.12, 2600)); await p.waitForTimeout(5000); await p.keyboard.press("Tab"); await p.evaluate(() => document.getElementById("launch").click());
await p.evaluate(() => { gz.manual(true); while (gz.hud()[4] < -.1) gz.step(.05, false); while (gz.hud()[4] < 3) gz.step(.05, false); });
for (let i = 0; i < 6; i++) { await p.waitForTimeout(500); console.log("after the burst", await lvl()); }
await p.evaluate(() => gz.manual(false));
console.log("frames in 3 s (software rendering):", await p.evaluate(() => new Promise(r => { let n = 0; const f = () => { n++; requestAnimationFrame(f); }; f(); setTimeout(() => r(n), 3000); })));
await b.close();
