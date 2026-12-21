/**
 * Crisp integer-aligned QR code canvas renderer backed by the installed `uqr` package.
 * Preserves quiet-zone margins and high-contrast modules for exported postcards and AR photos.
 */
import { encode } from 'uqr';

export interface DrawQrCanvasOptions {
  /** Quiet zone in QR modules (default: 2). */
  border?: number;
  /** Error correction level (default: 'M'). */
  ecc?: 'L' | 'M' | 'Q' | 'H';
  /** Dark module fill color (default: '#1C140D'). */
  darkColor?: string;
  /** Light background fill color (default: '#FFFFFF'). */
  lightColor?: string;
  /** Optional outer border stroke color for the QR card. */
  frameStroke?: string;
  /** Corner radius of the white backing card (default: 12). */
  radius?: number;
}

/**
 * Render a scannable QR code inside `(x, y, size, size)` with guaranteed quiet-zone padding
 * and integer-aligned modules so exported PNGs remain sharp even when compressed by chat apps.
 */
export function drawQrCodeOnCanvas(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number,
  opts: DrawQrCanvasOptions = {},
): boolean {
  if (!value || size < 32) return false;

  const {
    border = 2,
    ecc = 'M',
    darkColor = '#1C140D',
    lightColor = '#FFFFFF',
    frameStroke = '#DFD2B8',
    radius = 12,
  } = opts;

  try {
    const qr = encode(value, { border, ecc });
    const modules = qr.size;
    if (modules <= 0) return false;

    const cell = Math.max(1, Math.floor(size / modules));
    const drawSize = cell * modules;
    const offsetX = Math.round(x + (size - drawSize) / 2);
    const offsetY = Math.round(y + (size - drawSize) / 2);

    ctx.save();
    ctx.fillStyle = lightColor;
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, radius);
    ctx.fill();

    if (frameStroke) {
      ctx.strokeStyle = frameStroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = darkColor;
    for (let row = 0; row < modules; row += 1) {
      const rowData = qr.data[row];
      for (let col = 0; col < modules; col += 1) {
        if (rowData[col]) {
          ctx.fillRect(offsetX + col * cell, offsetY + row * cell, cell, cell);
        }
      }
    }
    ctx.restore();
    return true;
  } catch {
    return false;
  }
}
