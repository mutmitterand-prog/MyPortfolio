export interface ImageCompressionOptions {
  maxDimension: number;
  maxDataUrlLength: number;
  preserveAlpha?: boolean;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    img.src = src;
  });
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  mime: 'image/webp' | 'image/jpeg',
  quality: number
): string {
  const result = canvas.toDataURL(mime, quality);
  if (mime === 'image/webp' && !result.startsWith('data:image/webp')) {
    return canvas.toDataURL('image/jpeg', quality);
  }
  return result;
}

export async function compressImageFile(
  file: File,
  options: ImageCompressionOptions
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    let width = img.naturalWidth || img.width || options.maxDimension;
    let height = img.naturalHeight || img.height || options.maxDimension;

    const longestSide = Math.max(width, height);
    if (longestSide > options.maxDimension) {
      const ratio = options.maxDimension / longestSide;
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const mime: 'image/webp' | 'image/jpeg' = options.preserveAlpha ? 'image/webp' : 'image/jpeg';
    const qualities = [0.84, 0.72, 0.6, 0.48, 0.36];

    for (let scaleAttempt = 0; scaleAttempt < 3; scaleAttempt++) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas indisponible.');
      }
      if (!options.preserveAlpha) {
        ctx.fillStyle = '#0d1117';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(img, 0, 0, width, height);

      for (const q of qualities) {
        const dataUrl = encodeCanvas(canvas, mime, q);
        if (dataUrl.length <= options.maxDataUrlLength) {
          return dataUrl;
        }
      }

      width = Math.max(120, Math.round(width * 0.72));
      height = Math.max(120, Math.round(height * 0.72));
    }

    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = width;
    fallbackCanvas.height = height;
    const ctx = fallbackCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas indisponible.');
    }
    ctx.drawImage(img, 0, 0, width, height);
    return encodeCanvas(fallbackCanvas, mime, 0.34);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
