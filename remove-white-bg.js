// remove-white-bg.js
// Usage:
//   node remove-white-bg.js
//   node remove-white-bg.js 240   // threshold (0-255), higher removes more near-white
//
// Input folder:  ./original
// Output folder: ./bg_removed
//
// Removes near-white background by making it transparent.

const fs = require("fs/promises");
const path = require("path");
const sharp = require("sharp");

const INPUT_DIR = path.resolve(process.cwd(), "original");
const OUTPUT_DIR = path.resolve(process.cwd(), "bg_removed");

const RAW_THRESHOLD = Number(process.argv[2]);
const THRESHOLD =
  Number.isFinite(RAW_THRESHOLD) && RAW_THRESHOLD >= 0 && RAW_THRESHOLD <= 255
    ? Math.round(RAW_THRESHOLD)
    : 240;

const ALLOWED_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif"]);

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

async function removeWhiteBg(inputPath) {
  const ext = path.extname(inputPath).toLowerCase();
  const baseName = path.basename(inputPath, ext);
  const outPath = path.join(OUTPUT_DIR, `${baseName}.png`);

  const { data, info } = await sharp(inputPath, { failOnError: false })
    .rotate()
    .removeAlpha()
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Set alpha based on luminance: near-white -> transparent
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    data[i + 3] = lum >= THRESHOLD ? 0 : 255;
  }

  const buf = await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png({ compressionLevel: 9 })
    .toBuffer();

  await fs.writeFile(outPath, buf);
  return { outPath, bytes: buf.byteLength };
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

  console.log(`Remove near-white background (threshold: ${THRESHOLD})`);
  console.log(`Input:  ${INPUT_DIR}`);
  console.log(`Output: ${OUTPUT_DIR}\n`);

  for (const file of files) {
    const before = (await fs.stat(file)).size;
    const result = await removeWhiteBg(file);

    console.log(
      `${path.basename(file)}  ${formatKB(before)} -> ${formatKB(result.bytes)}`
    );
  }

  console.log("\nDone.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
