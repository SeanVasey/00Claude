#!/usr/bin/env node
/**
 * Generate the full favicon / PWA / Apple-touch icon suite from the master SVG.
 *
 * Master (source of truth): 00claude-icon-ios.svg
 *   - A fully styled app icon: dark rounded-rect body, upper sheen, brand mark,
 *     outer glow and crisp border. This is the artwork Sean provided for the iOS
 *     Home Screen, so Apple-touch icons are rasterized from it verbatim.
 *
 * Two variants are DERIVED from the master (never hand-edited) and written next
 * to it so the derivation is inspectable and reproducible:
 *   - 00claude-icon.svg          → transparent background, mark only. Used for
 *     the browser favicon, PWA "any" icons and the in-app BrandLogo, where a
 *     transparent background is ideal (glass panels, light/dark tinting).
 *   - 00claude-icon-maskable.svg → full-bleed gradient body + mark, no rounding,
 *     glow or border. Used for the PWA "maskable" icons so launcher masks always
 *     clip into opaque artwork.
 *
 * All rasters are produced with sharp (libvips + librsvg). PNG alpha is
 * preserved end-to-end; nothing is composited onto a solid color.
 *
 * Usage: node scripts/generate-icons.mjs
 */
import sharp from "sharp";
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ICONS_DIR = join(ROOT, "public", "icons");
const PUBLIC_DIR = join(ROOT, "public");
const APP_DIR = join(ROOT, "app");

const MASTER_NAME = "00claude-icon-ios.svg";
const TRANSPARENT_NAME = "00claude-icon.svg";
const MASKABLE_NAME = "00claude-icon-maskable.svg";

mkdirSync(ICONS_DIR, { recursive: true });

const masterPath = join(ROOT, MASTER_NAME);
if (!existsSync(masterPath)) {
  throw new Error(`Master icon not found: ${masterPath}`);
}
const master = readFileSync(masterPath, "utf8");

// ── Derive variant SVGs from the master ──────────────────────────────────────

/** Extract a balanced <g>…</g> block starting at the given opening-tag anchor. */
function extractBalancedGroup(svg, anchor) {
  const start = svg.indexOf(anchor);
  if (start < 0) throw new Error(`Anchor not found in master SVG: ${anchor}`);
  const tagRe = /<\/?g\b[^>]*>/g;
  tagRe.lastIndex = start;
  let depth = 0;
  let m;
  while ((m = tagRe.exec(svg))) {
    if (m[0].startsWith("</")) {
      depth--;
      if (depth === 0) return svg.slice(start, m.index + m[0].length);
    } else {
      depth++;
    }
  }
  throw new Error("Unbalanced <g> nesting while extracting the mark group");
}

// The brand mark group is uniquely identified by its transform.
const MARK_ANCHOR = '<g transform="translate(-42.957,-42.415) scale(2.05540)">';
const mark = extractBalancedGroup(master, MARK_ANCHOR);

const defsMatch = master.match(/<defs>[\s\S]*?<\/defs>/);
if (!defsMatch) throw new Error("Could not locate <defs> in master SVG");
const defs = defsMatch[0];

const SVG_OPEN =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">';

const transparentSvg = `${SVG_OPEN}
<!-- Derived from ${MASTER_NAME}: brand mark only, transparent background. Regenerate via scripts/generate-icons.mjs. -->
${mark}
</svg>
`;

const maskableSvg = `${SVG_OPEN}
<!-- Derived from ${MASTER_NAME}: full-bleed gradient body + mark for PWA maskable icons. Regenerate via scripts/generate-icons.mjs. -->
${defs}
<rect x="0" y="0" width="1024" height="1024" fill="url(#bodyGrad)"/>
<rect x="0" y="0" width="1024" height="1024" fill="url(#sheen)"/>
${mark}
</svg>
`;

// Transparent master lives at repo root (parity with the styled master) and in public/icons.
writeFileSync(join(ROOT, TRANSPARENT_NAME), transparentSvg);
writeFileSync(join(ICONS_DIR, TRANSPARENT_NAME), transparentSvg);
writeFileSync(join(ICONS_DIR, MASKABLE_NAME), maskableSvg);
// Serve the styled master too, so head tags / manifests can reference it if needed.
copyFileSync(masterPath, join(ICONS_DIR, MASTER_NAME));
console.log(`Derived: ${TRANSPARENT_NAME}, ${MASKABLE_NAME} (+ copied ${MASTER_NAME})`);

// ── Rasterize ────────────────────────────────────────────────────────────────

/** Render an SVG string to a crisp 1024² RGBA source buffer. */
async function renderSource(svg) {
  return sharp(Buffer.from(svg), { density: 72 }) // width="1024" @ 72dpi ⇒ 1024px
    .resize(1024, 1024, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
}

async function emit(sourceBuf, name, size) {
  const out = join(ICONS_DIR, name);
  await sharp(sourceBuf)
    .resize(size, size, { kernel: "lanczos3" })
    .png({ compressionLevel: 9 })
    .toFile(out);
  console.log(`  ${name} (${size}×${size})`);
}

/** Build a multi-image .ico (PNG-encoded entries) from {size, buf} pairs. */
function buildIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(entries.length, 4);
  const dir = [];
  const images = [];
  let offset = 6 + entries.length * 16;
  for (const { size, buf } of entries) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0); // width
    e.writeUInt8(size >= 256 ? 0 : size, 1); // height
    e.writeUInt8(0, 2); // palette count
    e.writeUInt8(0, 3); // reserved
    e.writeUInt16LE(1, 4); // color planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(buf.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += buf.length;
    dir.push(e);
    images.push(buf);
  }
  return Buffer.concat([header, ...dir, ...images]);
}

const transparentSrc = await renderSource(transparentSvg);
const iosSrc = await renderSource(master);
const maskableSrc = await renderSource(maskableSvg);

// Favicon + PWA "any" + in-app logo rasters — transparent.
console.log("Transparent rasters:");
await emit(transparentSrc, "favicon-16.png", 16);
await emit(transparentSrc, "favicon-32.png", 32);
await emit(transparentSrc, "icon-96.png", 96);
await emit(transparentSrc, "icon-144.png", 144);
await emit(transparentSrc, "icon-192.png", 192);
await emit(transparentSrc, "icon-384.png", 384);
await emit(transparentSrc, "icon-512.png", 512);
await emit(transparentSrc, "icon-1024.png", 1024);

// Apple-touch icons — the styled master, exactly as Sean designed it.
console.log("Apple-touch rasters (styled master):");
await emit(iosSrc, "apple-touch-icon.png", 180);
await emit(iosSrc, "apple-touch-icon-180.png", 180);
await emit(iosSrc, "apple-touch-icon-167.png", 167);
await emit(iosSrc, "apple-touch-icon-152.png", 152);
await emit(iosSrc, "apple-touch-icon-120.png", 120);

// PWA maskable — full-bleed opaque artwork.
console.log("Maskable rasters (full-bleed):");
await emit(maskableSrc, "icon-192-maskable.png", 192);
await emit(maskableSrc, "icon-512-maskable.png", 512);

// Multi-size favicon.ico (16/32/48) from the transparent source.
const icoEntries = await Promise.all(
  [16, 32, 48].map(async (size) => ({
    size,
    buf: await sharp(transparentSrc).resize(size, size, { kernel: "lanczos3" }).png().toBuffer(),
  })),
);
const ico = buildIco(icoEntries);
writeFileSync(join(ICONS_DIR, "favicon.ico"), ico);
writeFileSync(join(PUBLIC_DIR, "favicon.ico"), ico);
// app/favicon.ico is the Next.js App Router auto-favicon served at /favicon.ico.
writeFileSync(join(APP_DIR, "favicon.ico"), ico);
console.log("  favicon.ico (16/32/48) → public/icons + public/ + app/");

console.log("\nDone. All icons generated from the master SVG.");
