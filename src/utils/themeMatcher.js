const rgbToHex = (r, g, b) => '#' + [r, g, b].map(x => {
  const hex = x.toString(16);
  return hex.length === 1 ? '0' + hex : hex;
}).join('');

export const extractColorPalette = (imageUrl) => {
  return new Promise((resolve) => {
    if (!imageUrl) {
      resolve(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        // Draw onto 10x10 canvas to average and extract colors quickly
        canvas.width = 10;
        canvas.height = 10;
        ctx.drawImage(img, 0, 0, 10, 10);

        const imgData = ctx.getImageData(0, 0, 10, 10).data;

        let rSum = 0, gSum = 0, bSum = 0, count = 0;
        let highestSaturation = 0;
        let vibrantColor = [255, 255, 255]; // fallback accent

        for (let i = 0; i < imgData.length; i += 4) {
          const r = imgData[i];
          const g = imgData[i + 1];
          const b = imgData[i + 2];
          const a = imgData[i + 3];

          if (a < 200) continue; // ignore highly transparent pixels

          rSum += r;
          gSum += g;
          bSum += b;
          count++;

          // RGB to HSL to check color saturation and brightness
          const rNorm = r / 255;
          const gNorm = g / 255;
          const bNorm = b / 255;
          const max = Math.max(rNorm, gNorm, bNorm);
          const min = Math.min(rNorm, gNorm, bNorm);
          const l = (max + min) / 2;
          const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));

          // Scan for vibrant, medium-brightness colors
          if (s > highestSaturation && l > 0.35 && l < 0.75) {
            highestSaturation = s;
            vibrantColor = [r, g, b];
          }
        }

        if (count === 0) {
          resolve(null);
          return;
        }

        const avgR = Math.round(rSum / count);
        const avgG = Math.round(gSum / count);
        const avgB = Math.round(bSum / count);

        // Darken dominant color to use as a background glow (15% scaling)
        const scale = 0.15;
        const domR = Math.round(avgR * scale);
        const domG = Math.round(avgG * scale);
        const domB = Math.round(avgB * scale);

        // Boost accent brightness if it's too dark
        let accent = vibrantColor;
        const brightness = (accent[0] * 299 + accent[1] * 587 + accent[2] * 114) / 1000;
        if (brightness < 80) {
          accent = accent.map(c => Math.min(255, Math.round(c * 1.6)));
        }

        resolve({
          dominant: [domR, domG, domB],
          accent: accent
        });
      } catch (e) {
        console.warn('Failed to extract color palette:', e);
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageUrl;
  });
};

export const applyMovieTheme = (palette) => {
  if (!palette) return;
  const { dominant, accent } = palette;
  const doc = document.documentElement;
  const accentStr = `${accent[0]}, ${accent[1]}, ${accent[2]}`;
  const accentHex = rgbToHex(accent[0], accent[1], accent[2]);

  doc.style.setProperty('--accent', accentStr);
  doc.style.setProperty('--accent-hex', accentHex);
  doc.style.setProperty('--accent-glow', `rgba(${accentStr}, 0.25)`);
  doc.style.setProperty('--bg-gradient', `radial-gradient(circle at top, rgba(${dominant[0]}, ${dominant[1]}, ${dominant[2]}, 0.25) 0%, #050505 100%)`);
};

export const restoreGlobalTheme = () => {
  const doc = document.documentElement;
  doc.style.removeProperty('--accent');
  doc.style.removeProperty('--accent-hex');
  doc.style.removeProperty('--accent-glow');
  doc.style.removeProperty('--bg-gradient');
};
