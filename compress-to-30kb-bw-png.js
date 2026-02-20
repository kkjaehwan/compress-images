// compress-to-30kb-bw-png.js
// Usage:
//   node compress-to-30kb-bw-png.js
//   node compress-to-30kb-bw-png.js 25000
const fs = require("fs/promises");
const path = require("path");
const sharp = require("sharp");

const INPUT_DIR = path.resolve(process.cwd(), "original");
const OUTPUT_DIR = path.resolve(process.cwd(), "compressed");

// 기본 30KB (원하면: node compress-to-30kb-bw-png.js 25000)
const TARGET_BYTES = Number(process.argv[2] ?? 30 * 1024);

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

async function compressToTargetPng2Color(inputPath, targetBytes) {
  const ext = path.extname(inputPath).toLowerCase();
  const baseName = path.basename(inputPath, ext);
  const outPath = path.join(OUTPUT_DIR, `${baseName}.png`);

  const originalBuffer = await fs.readFile(inputPath);
  const meta = await sharp(originalBuffer, { failOnError: false }).metadata();
  const origWidth = meta.width ?? 0;

  // 1) threshold를 바꿔가며 시도 (선이 너무 끊기거나 뭉개지는 문제도 완화)
  const thresholdSteps = [215, 205, 195, 185, 175];

  // 2) 그래도 크면 리사이즈로 강제 감량 (라인아트는 해상도가 용량의 핵심)
  const resizeSteps = [1.0, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4];

  let best = null; // { buffer, bytes, settings }

  for (const thr of thresholdSteps) {
    for (const scale of resizeSteps) {
      const width =
        origWidth && scale < 1.0
          ? Math.max(320, Math.round(origWidth * scale))
          : undefined;

      const buf = await sharp(originalBuffer, { failOnError: false })
        .rotate()
        .grayscale()
        .threshold(thr) // 흑/백 2톤화
        .resize(width ? { width, withoutEnlargement: true } : undefined)
        .png({
          palette: true,
          colors: 2, // 무조건 2색 (검정/흰색)
          compressionLevel: 9,
          adaptiveFiltering: true,
        })
        .toBuffer();

      const bytes = buf.byteLength;

      if (!best || bytes < best.bytes) {
        best = { buffer: buf, bytes, settings: { thr, scale, width } };
      }

      if (bytes <= targetBytes) {
        await fs.writeFile(outPath, buf);
        return { ok: true, outPath, bytes, settings: { thr, scale, width } };
      }
    }
  }

  // 목표 미달성 시에도 가장 작은 결과 저장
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

  console.log(`Target: ${formatKB(TARGET_BYTES)} 이하`);
  console.log(`Input:  ${INPUT_DIR}`);
  console.log(`Output: ${OUTPUT_DIR}\n`);

  for (const file of files) {
    const before = (await fs.stat(file)).size;

    const result = await compressToTargetPng2Color(file, TARGET_BYTES);
    const status = result.ok ? "OK " : "WARN";

    console.log(
      `[${status}] ${path.basename(file)}  ${formatKB(before)} -> ${formatKB(
        result.bytes
      )}  (thr=${result.settings.thr}, scale=${result.settings.scale})`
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
