// Draws the app icon: the red skull from the simulator inside a target ring.
import { createRequire } from "module"; import fs from "fs";
const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright");
const here = import.meta.dirname, d = /const SKULL = .*? d="([^"]+)"/.exec(fs.readFileSync(here + "/../page.html", "utf8"))[1];
const art = `<circle cx="54" cy="54" r="30" fill="none" stroke="#cdc79c" stroke-width="1.6"/><path d="M54 20v8M54 80v8M20 54h8M80 54h8" stroke="#cdc79c" stroke-width="2.4"/><path transform="translate(34.800 35) scale(.6)" fill="#ff4632" fill-rule="evenodd" d="${d}"/>`;
const b = await chromium.launch(), p = await b.newPage();
const draw = async (file, px, box, back) => { fs.mkdirSync(file.replace(/\/[^/]*$/, ""), { recursive: true }); await p.setViewportSize({ width: px, height: px }); await p.setContent(`<body style="margin:0"><svg width="${px}" height="${px}" viewBox="${box}" style="display:block">${back}${art}</svg>`); await p.screenshot({ path: file, omitBackground: true }); };
await draw(here + "/res/drawable-nodpi/icon_front.png", 432, "0 0 108 108", "");
for (const [n, px] of [["mdpi", 48], ["hdpi", 72], ["xhdpi", 96], ["xxhdpi", 144], ["xxxhdpi", 192]]) await draw(`${here}/res/mipmap-${n}/icon.png`, px, "14 14 80 80", `<rect x="16" y="16" width="76" height="76" rx="14" fill="#131713"/>`);
await b.close();
