import { useEffect, useState } from 'react';
import { Material } from './types';
import { getSwatchUrl } from './imageUtils';

// Extract dominant color from an image URL using a canvas
async function extractDominantColor(imageUrl: string): Promise<string | null> {
  return new Promise(resolve => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(null); return; }
        ctx.drawImage(img, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;
        let r = 0, g = 0, b = 0, count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a > 128) {
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            count++;
          }
        }
        if (count === 0) { resolve(null); return; }
        const toHex = (v: number) => Math.round(v / count).toString(16).padStart(2, '0');
        resolve(`#${toHex(r)}${toHex(g)}${toHex(b)}`);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageUrl;
  });
}

const colorCache = new Map<string, string>();

export function useMaterialColor(material: Material | null | undefined, fallback: string): string {
  const [color, setColor] = useState<string>(fallback);

  useEffect(() => {
    if (!material?.image_url) {
      setColor(fallback);
      return;
    }
    const url = getSwatchUrl(material.image_url);
    if (colorCache.has(url)) {
      setColor(colorCache.get(url)!);
      return;
    }
    extractDominantColor(url).then(c => {
      if (c) {
        colorCache.set(url, c);
        setColor(c);
      } else {
        setColor(fallback);
      }
    });
  }, [material?.id, material?.image_url, fallback]);

  return color;
}
