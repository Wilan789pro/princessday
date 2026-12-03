/**
 * Canvas helpers for PNG exports (local only, nothing uploaded). SVG art is
 * serialized from the live DOM (no react-dom/server needed) and drawn onto a
 * canvas; text is drawn with the site's loaded web fonts.
 */
import { canvasToBlob, loadSvgImage } from '../../garden/exportImage';

export const FONTS = {
  serif: "'Cormorant Garamond', 'Times New Roman', Georgia, serif",
  sans: "'Manrope Variable', 'Manrope', system-ui, sans-serif",
  mono: "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace",
};

/** Serialize a rendered <svg> as standalone markup at a given pixel size (CSS animation classes are ignored by <img>). */
export function svgMarkup(svg: SVGSVGElement, width: number, height: number): string {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.removeAttribute('class');
  clone.removeAttribute('style');
  return new XMLSerializer().serializeToString(clone);
}

export async function drawSvg(ctx: CanvasRenderingContext2D, svg: SVGSVGElement | string, x: number, y: number, w: number, h: number): Promise<void> {
  const markup = typeof svg === 'string' ? svg : svgMarkup(svg, Math.round(w), Math.round(h));
  const img = await loadSvgImage(markup);
  ctx.drawImage(img, x, y, w, h);
}

export async function newCanvas(width: number, height: number): Promise<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }> {
  // make sure the web fonts are ready before drawing text
  try {
    await Promise.all([document.fonts.load(`600 40px ${FONTS.serif}`), document.fonts.load(`500 20px ${FONTS.sans}`), document.fonts.load(`500 20px ${FONTS.mono}`)]);
  } catch {
    /* fall back to system fonts */
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available.');
  return { canvas, ctx };
}

export async function finish(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await canvasToBlob(canvas);
  canvas.width = canvas.height = 0; // release memory early (iOS)
  return blob;
}

/** Word-wrapped, centred (or left) text; returns the y after the last line. */
export function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, align: CanvasTextAlign = 'center'): number {
  ctx.textAlign = align;
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    lines.push(line);
  }
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
  return y + lines.length * lineHeight;
}

/** A soft night-sky card background with a gold frame – the look of every keepsake export. */
export function keepsakeBackground(ctx: CanvasRenderingContext2D, w: number, h: number, accent = '#f2c66d') {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0c2241');
  g.addColorStop(1, '#071426');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w / 2, h * 0.38, 10, w / 2, h * 0.38, w * 0.7);
  glow.addColorStop(0, 'rgba(255,216,154,0.20)');
  glow.addColorStop(1, 'rgba(255,216,154,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = Math.max(2, w / 400);
  const m = w * 0.035;
  ctx.strokeRect(m, m, w - 2 * m, h - 2 * m);
  ctx.globalAlpha = 0.35;
  ctx.strokeRect(m * 1.5, m * 1.5, w - 3 * m, h - 3 * m);
  ctx.globalAlpha = 1;
}

/** "Princess Prism · 18 December 2026"-style footers etc. share this small caps line. */
export function smallCaps(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour = 'rgba(233,242,252,0.6)') {
  ctx.font = `500 ${size}px ${FONTS.mono}`;
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.fillText(text.toUpperCase().split('').join(String.fromCharCode(8202)), x, y);
}
