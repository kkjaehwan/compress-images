// resize-png-1024.js
// Usage:
//   node resize-png-1024.js
//
// Resize PNGs in ./original to width 1024 (no upscaling), output to ./resize_1024

const fs = require("fs/promises");
const path = require("path");
const sharp = require("sharp");

const INPUT_DIR = path.resolve(process.cwd(), "original");
const OUTPUT_DIR = path.resolve(process.cwd(), "resize_1024");
const TARGET_WIDTH = 1024;

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function listPngFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  return entries
    .filter((e) => e.isFile())
    .map((e) => path.join(dir, e.name))
    .filter((p) => path.extname(p).toLowerCase() === ".png");
}

function formatKB(bytes) {
  return `${(bytes / 1024).toFixed(1)}KB`;
}

async function resizePng(inputPath) {
  const baseName = path.basename(inputPath);
  const outPath = path.join(OUTPUT_DIR, baseName);

  const buf = await sharp(inputPath, { failOnError: false })
    .rotate()
    .resize({
      width: TARGET_WIDTH,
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
    console.error(`Create ./original and put PNG images inside it.`);
    process.exit(1);
  }

  const files = await listPngFiles(INPUT_DIR);
  if (!files.length) {
    console.log(`No PNG images found in: ${INPUT_DIR}`);
    return;
  }

  console.log(`Resize PNG width to ${TARGET_WIDTH}px (no upscaling)`);
  console.log(`Input:  ${INPUT_DIR}`);
  console.log(`Output: ${OUTPUT_DIR}\n`);

  for (const file of files) {
    const before = (await fs.stat(file)).size;
    const result = await resizePng(file);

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
