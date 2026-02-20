// soften-black-lines.js
// Usage:
//   node soften-black-lines.js
//   node soften-black-lines.js 80 1.0   // black threshold, blur sigma
//
// Input folder:  ./original
// Output folder: ./soft_black_lines
//
// Makes black lines look softer on white by blurring the black mask.

const fs = require("fs/promises");
const path = require("path");
const sharp = require("sharp");

const INPUT_DIR = path.resolve(process.cwd(), "original");
const OUTPUT_DIR = path.resolve(process.cwd(), "soft_black_lines");

const RAW_THRESHOLD = Number(process.argv[2]);
const RAW_SIGMA = Number(process.argv[3]);

const BLACK_THRESHOLD =
  Number.isFinite(RAW_THRESHOLD) && RAW_THRESHOLD >= 0 && RAW_THRESHOLD <= 255
    ? Math.round(RAW_THRESHOLD)
    : 40;

const BLUR_SIGMA =
  Number.isFinite(RAW_SIGMA) && RAW_SIGMA >= 0 ? RAW_SIGMA : 0.6;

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

async function softenBlackLines(inputPath) {
  const ext = path.extname(inputPath).toLowerCase();
  const baseName = path.basename(inputPath, ext);
  const outPath = path.join(OUTPUT_DIR, `${baseName}.png`);

  const base = sharp(inputPath, { failOnError: false })
    .rotate()
    .removeAlpha()
    .toColourspace("b-w");

  const { data: maskData, info } = await base
    .clone()
    .threshold(BLACK_THRESHOLD) // black -> 0, white -> 255
    .negate() // black lines -> 255
    .blur(BLUR_SIGMA)
    .raw()
    .toBuffer({ resolveWithObject: true });

  const blackRgb = Buffer.alloc(info.width * info.height * 3, 0);

  const { data: blackRgba } = await sharp(blackRgb, {
    raw: { width: info.width, height: info.height, channels: 3 },
  })
    .joinChannel(maskData, {
      raw: { width: info.width, height: info.height, channels: 1 },
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const buf = await sharp({
    create: {
      width: info.width,
      height: info.height,
      channels: 3,
      background: { r: 255, g: 255, b: 255 },
    },
  })
    .composite([
      {
        input: blackRgba,
        raw: { width: info.width, height: info.height, channels: 4 },
      },
    ])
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

  console.log(`Soften black lines (threshold: ${BLACK_THRESHOLD}, blur: ${BLUR_SIGMA})`);
  console.log(`Input:  ${INPUT_DIR}`);
  console.log(`Output: ${OUTPUT_DIR}\n`);

  for (const file of files) {
    const before = (await fs.stat(file)).size;
    const result = await softenBlackLines(file);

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
