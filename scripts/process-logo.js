const { Jimp } = require("jimp");
const path = require("path");

async function processLogo() {
  const inputPath = path.join(process.cwd(), "public/images/brand/official-logo.jpg");
  console.log("Reading:", inputPath);

  const image = await Jimp.read(inputPath);
  const width = image.bitmap.width;
  const height = image.bitmap.height;

  // 1. Find bounding box of non-black pixels (threshold > 25)
  let minX = width, minY = height, maxX = 0, maxY = 0;

  image.scan(0, 0, width, height, (x, y, idx) => {
    const r = image.bitmap.data[idx];
    const g = image.bitmap.data[idx + 1];
    const b = image.bitmap.data[idx + 2];
    const brightness = (r + g + b) / 3;

    if (brightness > 30) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  });

  const pad = 10;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);

  const cropW = maxX - minX;
  const cropH = maxY - minY;

  console.log(`Cropping logo to ${cropW}x${cropH} (from ${width}x${height})`);

  // Crop to content
  image.crop({ x: minX, y: minY, w: cropW, h: cropH });

  // Clone 1: White on Transparent
  const whiteImg = image.clone();
  whiteImg.scan(0, 0, cropW, cropH, (x, y, idx) => {
    const r = whiteImg.bitmap.data[idx];
    const g = whiteImg.bitmap.data[idx + 1];
    const b = whiteImg.bitmap.data[idx + 2];
    const brightness = (r + g + b) / 3;

    // Use brightness as alpha
    const alpha = Math.min(255, Math.max(0, Math.round((brightness / 255) * 255 * 1.1)));
    whiteImg.bitmap.data[idx] = 255;
    whiteImg.bitmap.data[idx + 1] = 255;
    whiteImg.bitmap.data[idx + 2] = 255;
    whiteImg.bitmap.data[idx + 3] = alpha > 20 ? alpha : 0;
  });
  await whiteImg.write(path.join(process.cwd(), "public/images/brand/logo-white.png"));
  console.log("Created: public/images/brand/logo-white.png");

  // Clone 2: Champagne Gold (#C8A96A) on Transparent
  const goldImg = image.clone();
  goldImg.scan(0, 0, cropW, cropH, (x, y, idx) => {
    const r = goldImg.bitmap.data[idx];
    const g = goldImg.bitmap.data[idx + 1];
    const b = goldImg.bitmap.data[idx + 2];
    const brightness = (r + g + b) / 3;

    const alpha = Math.min(255, Math.max(0, Math.round((brightness / 255) * 255 * 1.1)));
    goldImg.bitmap.data[idx] = 200;      // #C8
    goldImg.bitmap.data[idx + 1] = 169;  // #A9
    goldImg.bitmap.data[idx + 2] = 106;  // #6A
    goldImg.bitmap.data[idx + 3] = alpha > 20 ? alpha : 0;
  });
  await goldImg.write(path.join(process.cwd(), "public/images/brand/logo-gold.png"));
  console.log("Created: public/images/brand/logo-gold.png");

  // Clone 3: Deep Luxury Black (#0B0B0D) on Transparent (for light backgrounds)
  const darkImg = image.clone();
  darkImg.scan(0, 0, cropW, cropH, (x, y, idx) => {
    const r = darkImg.bitmap.data[idx];
    const g = darkImg.bitmap.data[idx + 1];
    const b = darkImg.bitmap.data[idx + 2];
    const brightness = (r + g + b) / 3;

    const alpha = Math.min(255, Math.max(0, Math.round((brightness / 255) * 255 * 1.1)));
    darkImg.bitmap.data[idx] = 11;
    darkImg.bitmap.data[idx + 1] = 11;
    darkImg.bitmap.data[idx + 2] = 13;
    darkImg.bitmap.data[idx + 3] = alpha > 20 ? alpha : 0;
  });
  await darkImg.write(path.join(process.cwd(), "public/images/brand/logo-dark.png"));
  console.log("Created: public/images/brand/logo-dark.png");

  console.log("All logo variations generated successfully!");
}

processLogo().catch(console.error);
