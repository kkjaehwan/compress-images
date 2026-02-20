// bw-000-fff.js
// Usage:
//   node bw-000-fff.js
//
// Input folder:  ./original
// Output folder: ./bw_000_fff
//
// Converts images to strict black/white only:
//   black = #000000, white = #ffffff

const fs = require("fs/promises");
const path = require("path");
const sharp = require("sharp");

const INPUT_DIR = path.resolve(process.cwd(), "original");
const OUTPUT_DIR = path.resolve(process.cwd(), "bw_000_fff");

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

async function toStrictBlackWhite(inputPath) {
  const ext = path.extname(inputPath).toLowerCase();
  const baseName = path.basename(inputPath, ext);
  const outPath = path.join(OUTPUT_DIR, `${baseName}.png`);

  const buf = await sharp(inputPath, { failOnError: false })
    .rotate()
    .grayscale()
    // Higher threshold => more gray becomes black
    .threshold(200) // 0 or 255 only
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

  console.log(`Black/White only: #000000 and #ffffff`);
  console.log(`Input:  ${INPUT_DIR}`);
  console.log(`Output: ${OUTPUT_DIR}\n`);

  for (const file of files) {
    const before = (await fs.stat(file)).size;
    const result = await toStrictBlackWhite(file);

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
