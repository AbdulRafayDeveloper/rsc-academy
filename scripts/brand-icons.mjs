// Generates brand SVGs, favicon.ico, apple-icon.png and PWA icons from the logo symbol.
// Run: node scripts/brand-icons.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const C = { ink: "#16163F", primary: "#3D3BBE", coral: "#FF7A59", sun: "#FFC83D", cream: "#FFF8EF" };
const mark = (sun, path, base) =>
  `<circle cx="27" cy="13" r="7" fill="${sun}"/><path d="M5 33c6-1 9-5 12-10s6-9 13-9" fill="none" stroke="${path}" stroke-width="4.5" stroke-linecap="round"/><path d="M5 33h30" stroke="${base}" stroke-width="4.5" stroke-linecap="round"/>`;

const iconOnly = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">${mark(C.sun, C.primary, C.coral)}</svg>`;
const appIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="9" fill="${C.cream}"/><g transform="translate(4 4) scale(0.8)">${mark(C.sun, C.primary, C.coral)}</g></svg>`;
const appIconSquare = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="${C.cream}"/><g transform="translate(6 6) scale(0.7)">${mark(C.sun, C.primary, C.coral)}</g></svg>`;
const word = (fill, sub) =>
  `<text x="50" y="26" font-family="Bricolage Grotesque, Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="22" fill="${fill}">BrightSteps</text><text x="51" y="38" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="600" font-size="8" letter-spacing="0.6" fill="${sub}">BY RAISING SUCCESSFUL CHILDREN</text>`;
const full = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 230 42" role="img" aria-label="BrightSteps by Raising Successful Children">${mark(C.sun, C.primary, C.coral)}${word(C.ink, "#5B5F7A")}</svg>`;
const white = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 230 42" role="img" aria-label="BrightSteps by Raising Successful Children">${mark("#fff", "#fff", "#fff")}${word("#fff", "rgba(255,255,255,.7)")}</svg>`;

mkdirSync("public/brand", { recursive: true });
writeFileSync("public/brand/logo.svg", full);
writeFileSync("public/brand/logo-white.svg", white);
writeFileSync("public/brand/logo-icon.svg", iconOnly);
writeFileSync("src/app/icon.svg", appIcon);

const png = (svg, size) => sharp(Buffer.from(svg), { density: 600 }).resize(size, size).png().toBuffer();
writeFileSync("src/app/apple-icon.png", await png(appIconSquare, 180));
writeFileSync("public/icon-192.png", await png(appIconSquare, 192));
writeFileSync("public/icon-512.png", await png(appIconSquare, 512));

// favicon.ico with an embedded 32x32 and 16x16 PNG
const sizes = [16, 32, 48];
const imgs = await Promise.all(sizes.map((s) => png(appIcon, s)));
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(imgs.length, 4);
let offset = 6 + 16 * imgs.length;
const dirs = imgs.map((buf, i) => {
  const d = Buffer.alloc(16);
  d.writeUInt8(sizes[i], 0); d.writeUInt8(sizes[i], 1); d.writeUInt8(0, 2); d.writeUInt8(0, 3);
  d.writeUInt16LE(1, 4); d.writeUInt16LE(32, 6); d.writeUInt32LE(buf.length, 8); d.writeUInt32LE(offset, 12);
  offset += buf.length;
  return d;
});
writeFileSync("src/app/favicon.ico", Buffer.concat([header, ...dirs, ...imgs]));
console.log("Brand icons written.");
