import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, extname } from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";

const jobs = [
  ["public/images/pages/relaxing-with-dubai-skyline.png", "public/images/optimized/relaxing-with-dubai-skyline.webp", 1600, 80],
  ["public/images/pages/mainimg.jpeg", "public/images/optimized/modern-living-room-960.webp", 960, 80],
  ["public/images/articles/Dubai-PropertyBlog4.jpg", "public/images/optimized/dubai-property-hero.webp", 1200, 60],
  // Cover logo display sizes at 3x density; WebP quality 100 is lossless.
  ["public/images/brand/CPM-primary-logo-header.png", "public/images/optimized/cordova-logo-header.webp", 720, 100],
  ["public/images/brand/CPM-primary-logo-footer.png", "public/images/optimized/cordova-logo-footer.webp", 600, 100],
  ["public/images/pages/cris4.jpg", "public/images/optimized/cris4.webp", 1000, 80],
  ["public/images/pages/joy1.jpg", "public/images/optimized/joy1.webp", 1000, 80],
  ["public/images/pages/rose1.jpg", "public/images/optimized/rose1.webp", 1000, 80],
  ["public/images/pages/car.jpg", "public/images/optimized/car.webp", 1000, 80],
  ["public/images/pages/mame.jpg", "public/images/optimized/mame.webp", 1000, 80],
  ["public/images/pages/will.jpg", "public/images/optimized/will.webp", 1000, 80],
  ["public/images/pages/1.jpg", "public/images/optimized/property-1.webp", 1600, 80],
  ["public/images/pages/2.png", "public/images/optimized/property-2.webp", 1600, 80],
  ["public/images/pages/3.png", "public/images/optimized/property-3.webp", 1600, 80],
  ["public/images/pages/4.png", "public/images/optimized/property-4.webp", 1600, 80],
  ["public/images/articles/2150225265.jpg", "public/images/optimized/article-document-calendar.webp", 1600, 80],
  ["public/images/articles/modern-cozy-living-room-wooden-wall-texture-background-interior-design-3d-rendering-scaled.jpg", "public/images/optimized/modern-living-room.webp", 1600, 80]
];

// Allow logo-only regeneration without rewriting unrelated images or favicons.
const logosOnly = process.argv.includes("--logos-only");
for (const [input, output, maxWidth, quality] of jobs.filter(([input]) => !logosOnly || input.startsWith("public/images/brand/"))) {
  const source = await readFile(input);
  const image = await loadImage(source);
  let crop = { x: 0, y: 0, width: image.width, height: image.height };
  if (input.endsWith("CPM-primary-logo-header.png")) {
    // Remove transparent margins so the header's width belongs to the artwork.
    const sourceCanvas = createCanvas(image.width, image.height);
    const context = sourceCanvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    let left = image.width, top = image.height, right = -1, bottom = -1;
    for (let y = 0; y < image.height; y++) {
      for (let x = 0; x < image.width; x++) {
        if (data[(y * image.width + x) * 4 + 3] > 0) {
          left = Math.min(left, x);
          top = Math.min(top, y);
          right = Math.max(right, x);
          bottom = Math.max(bottom, y);
        }
      }
    }
    if (right >= left) crop = { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
  }
  const scale = Math.min(1, maxWidth / crop.width);
  const width = Math.max(1, Math.round(crop.width * scale));
  const height = Math.max(1, Math.round(crop.height * scale));
  const canvas = createCanvas(width, height);
  canvas.getContext("2d").drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, canvas.encodeSync("webp", quality));
  process.stdout.write(`${input} -> ${output} (${width}x${height}, ${extname(output).slice(1)})\n`);
}

if (!logosOnly) await import("./generate-favicons.mjs");
