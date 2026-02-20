// convert-to-avif.js
// Usage:
//   node convert-to-avif.js
//   node convert-to-avif.js 60     // quality (1-100, default 60)
//   node convert-to-avif.js 60 6   // quality + effort (0-9, default 6)
//
// Input folder:  ./original
// Output folder: ./avif

const fs = require("fs/promises");
const path = require("path");
const sharp = require("sharp");

const INPUT_DIR = path.resolve(process.cwd(), "original");
const OUTPUT_DIR = path.resolve(process.cwd(), "avif");

const RAW_QUALITY = Number(process.argv[2]);
const RAW_EFFORT = Number(process.argv[3]);

const QUALITY =
  Number.isFinite(RAW_QUALITY) && RAW_QUALITY > 0 && RAW_QUALITY <= 100
    ? Math.round(RAW_QUALITY)
    : 60;

const EFFORT =
  Number.isFinite(RAW_EFFORT) && RAW_EFFORT >= 0 && RAW_EFFORT <= 9
    ? Math.round(RAW_EFFORT)
    : 6;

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

async function convertToAvif(inputPath, quality, effort) {
  const ext = path.extname(inputPath).toLowerCase();
  const baseName = path.basename(inputPath, ext);
  const outPath = path.join(OUTPUT_DIR, `${baseName}.avif`);

  const buf = await sharp(inputPath, { failOnError: false })
    .rotate()
    .avif({ quality, effort })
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

  console.log(`AVIF quality: ${QUALITY}, effort: ${EFFORT}`);
  console.log(`Input:  ${INPUT_DIR}`);
  console.log(`Output: ${OUTPUT_DIR}\n`);

  for (const file of files) {
    const before = (await fs.stat(file)).size;
    const result = await convertToAvif(file, QUALITY, EFFORT);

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
