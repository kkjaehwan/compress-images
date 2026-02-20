// compress-to-60kb-color-png.js
// Usage:
//   node compress-to-60kb-color-png.js            // default 60KB target
//   node compress-to-60kb-color-png.js 61440      // 60KB
//   node compress-to-60kb-color-png.js 61440 1200 // force 1200px width
//
// Input folder:  ./original
// Output folder: ./compressed
//
// Notes:
// - PNG has no "quality" slider. To force a target size, you must reduce
//   (1) resolution (resize) and/or (2) color complexity (palette quantization).
// - This script keeps COLOR (not 2-tone). It uses palette PNG (indexed color)
//   with decreasing colors + resize steps until it hits TARGET_BYTES.
// - If it cannot reach target, it still writes the smallest result and prints WARN.

const fs = require("fs/promises");
const path = require("path");
const sharp = require("sharp");

const INPUT_DIR = path.resolve(process.cwd(), "original");
const OUTPUT_DIR = path.resolve(process.cwd(), "compressed");

// default 60KB (you can override: node compress-to-60kb-color-png.js 61440 <width>)
const TARGET_BYTES = Number(process.argv[2] ?? 60 * 1024);
const RAW_TARGET_WIDTH = Number(process.argv[3]);
const TARGET_WIDTH =
  Number.isFinite(RAW_TARGET_WIDTH) && RAW_TARGET_WIDTH > 0
    ? Math.round(RAW_TARGET_WIDTH)
    : undefined;

const ALLOWED_EXT = new Set([".png", ".jpg", ".jpeg", ".webp"]);

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function listFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  return entries
    .filter((e) => e.isFile())
    .map((e) => path.join(dir, e.name))
    .filter((p) => ALLOWED_EXT.has(path.extname(p).toLowerCase()));
}

function formatKB(bytes) {
  return `${(bytes / 1024).toFixed(1)}KB`;
}

/**
 * Color PNG compressor with target byte size.
 * Strategy:
 * 1) Try palette PNG with decreasing "colors" (256 -> 16)
 * 2) If still big, reduce resolution with resize steps (1.0 -> 0.4)
 *
 * Tradeoffs:
 * - Lower colors => more color banding / simplification
 * - Lower scale  => less detail, but most effective for size
 */
async function compressToTargetColorPng(inputPath, targetBytes, targetWidth) {
  const ext = path.extname(inputPath).toLowerCase();
  const baseName = path.basename(inputPath, ext);
  const outPath = path.join(OUTPUT_DIR, `${baseName}.png`);

  const originalBuffer = await fs.readFile(inputPath);
  const meta = await sharp(originalBuffer, { failOnError: false }).metadata();
  const origWidth = meta.width ?? 0;
  const requestedWidth =
    typeof targetWidth === "number" && targetWidth > 0
      ? origWidth > 0
        ? Math.min(targetWidth, origWidth)
        : targetWidth
      : undefined;

  // Palette sizes to try (bigger -> smaller)
  const colorSteps = [256, 192, 128, 96, 64, 48, 32, 24, 16];

  // Resolution scaling steps (bigger -> smaller)
  const resizeSteps = [1.0, 0.9, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5, 0.45, 0.4];

  // Safety: do not shrink below this width unless absolutely needed
  const MIN_WIDTH = 1024;

  let best = null; // { buffer, bytes, settings }

  for (const scale of resizeSteps) {
    const widthByScale =
      origWidth && scale < 1.0
        ? Math.max(MIN_WIDTH, Math.round(origWidth * scale))
        : undefined;

    const width =
      requestedWidth && widthByScale
        ? Math.min(requestedWidth, widthByScale)
        : requestedWidth ?? widthByScale;

    for (const colors of colorSteps) {
      const pipeline = sharp(originalBuffer, { failOnError: false }).rotate();
      const resized = width
        ? pipeline.resize({ width, withoutEnlargement: true })
        : pipeline;

      const buf = await resized
        .png({
          palette: true, // indexed PNG
          colors, // max palette size
          compressionLevel: 9,
          adaptiveFiltering: true,
        })
        .toBuffer();

      const bytes = buf.byteLength;

      if (!best || bytes < best.bytes) {
        best = { buffer: buf, bytes, settings: { scale, width, colors } };
      }

      if (bytes <= targetBytes) {
        await fs.writeFile(outPath, buf);
        return { ok: true, outPath, bytes, settings: { scale, width, colors } };
      }
    }
  }

  // Not reached target: still write smallest result
  await fs.writeFile(outPath, best.buffer);
  return { ok: false, outPath, bytes: best.bytes, settings: best.settings };
}

async function main() {
  await ensureDir(OUTPUT_DIR);

  try {
    await fs.access(INPUT_DIR);
  } catch {
    console.error(`Input folder not found: ${INPUT_DIR}`);
    console.error(`Create ./original and put images inside it.`);
    process.exit(1);
  }

  const files = await listFiles(INPUT_DIR);
  if (!files.length) {
    console.log(`No images found in: ${INPUT_DIR}`);
    return;
  }

  console.log(`Target: ${formatKB(TARGET_BYTES)} 이하 (PNG, color 유지)`);
  if (TARGET_WIDTH) {
    console.log(`Width cap: ${TARGET_WIDTH}px (will not enlarge beyond source width)`);
  }
  console.log(`Input:  ${INPUT_DIR}`);
  console.log(`Output: ${OUTPUT_DIR}\n`);

  for (const file of files) {
    const before = (await fs.stat(file)).size;

    const result = await compressToTargetColorPng(file, TARGET_BYTES, TARGET_WIDTH);
    const status = result.ok ? "OK " : "WARN";

    console.log(
      `[${status}] ${path.basename(file)}  ${formatKB(before)} -> ${formatKB(
        result.bytes
      )}  (colors=${result.settings.colors}, scale=${result.settings.scale})`
    );

    if (!result.ok) {
      console.log(
        `       목표(${formatKB(TARGET_BYTES)}) 미달성. 그래도 최저 용량 결과로 저장됨.`
      );
    }
  }

  console.log("\nDone.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
