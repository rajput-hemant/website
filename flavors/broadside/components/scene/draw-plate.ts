import type { Plate } from "@/flavors/broadside/lib/plates";
import {
  layoutPlate,
  PLATE_H,
  PLATE_W,
} from "@/flavors/broadside/lib/scene/plate-layout";

export type PlateColors = {
  paper: string;
  ink: string;
  signal: string;
  onSignal: string;
};

export type PlateFonts = { display: string; sans: string };

/** The font stacks the page already loaded, read from the CSS variables next/font defines on <html>. */
export function plateFonts(): PlateFonts {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) =>
    style.getPropertyValue(name).trim() || fallback;
  return {
    display: read("--font-anybody", "Arial Narrow, sans-serif"),
    sans: read("--font-instrument", "system-ui, sans-serif"),
  };
}

/**
 * Prints a plate onto a 2D canvas: the sheet's texture. The same layout the
 * SVG poster draws (`layoutPlate`), here with real text metrics. Text is
 * part of the picture only; the page's own DOM holds every word.
 */
export function drawPlate(
  ctx: CanvasRenderingContext2D,
  plate: Plate,
  colors: PlateColors,
  fonts: PlateFonts
) {
  const display = (size: number, weight = 800) =>
    `${weight} ${size}px ${fonts.display}`;
  ctx.textBaseline = "alphabetic";
  ctx.fontStretch = "semi-expanded";
  const layout = layoutPlate(plate, (text, size) => {
    ctx.font = display(size);
    return ctx.measureText(text).width;
  });

  ctx.clearRect(0, 0, PLATE_W, PLATE_H);
  ctx.fillStyle = colors.paper;
  ctx.fillRect(0, 0, PLATE_W, PLATE_H);

  ctx.strokeStyle = colors.ink;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2;
  for (const [x, y] of layout.marks) {
    ctx.beginPath();
    ctx.moveTo(x - 9, y);
    ctx.lineTo(x + 9, y);
    ctx.moveTo(x, y - 9);
    ctx.lineTo(x, y + 9);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = colors.ink;
  ctx.font = `600 22px ${fonts.sans}`;
  ctx.fontStretch = "normal";
  ctx.letterSpacing = "3px";
  ctx.globalAlpha = 0.75;
  ctx.textAlign = "left";
  ctx.fillText(layout.header.left.toUpperCase(), 40, layout.header.y);
  ctx.textAlign = "right";
  ctx.fillText(layout.header.right, PLATE_W - 40, layout.header.y);
  ctx.globalAlpha = 1;
  ctx.letterSpacing = "0px";
  ctx.fillRect(40, layout.rule.y, PLATE_W - 80, 4);

  ctx.textAlign = "left";
  ctx.fontStretch = "semi-expanded";
  ctx.fillStyle = colors.ink;
  for (const line of layout.title) {
    ctx.font = display(line.size);
    ctx.letterSpacing = `${Math.round(-line.size * 0.03)}px`;
    ctx.fillText(line.text, 40, line.y);
  }
  ctx.letterSpacing = "0px";

  const { block, numeral } = layout;
  ctx.fillStyle = colors.signal;
  ctx.fillRect(block.x, block.y, block.w, block.h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(block.x, block.y, block.w, block.h);
  ctx.clip();
  ctx.fillStyle = colors.onSignal;
  ctx.font = display(numeral.size, 900);
  ctx.fontStretch = "expanded";
  ctx.letterSpacing = `${Math.round(-numeral.size * 0.04)}px`;
  ctx.fillText(numeral.text, numeral.x, numeral.y);
  ctx.restore();
  ctx.letterSpacing = "0px";

  ctx.fillStyle = colors.ink;
  ctx.fillRect(40, layout.footer.y - 34, PLATE_W - 80, 2);
  ctx.font = `600 20px ${fonts.sans}`;
  ctx.fontStretch = "normal";
  ctx.letterSpacing = "2px";
  ctx.globalAlpha = 0.8;
  ctx.textAlign = "left";
  ctx.fillText(layout.footer.left.toUpperCase(), 40, layout.footer.y);
  ctx.textAlign = "right";
  ctx.fillText(
    layout.footer.right.toUpperCase(),
    PLATE_W - 40,
    layout.footer.y
  );
  ctx.globalAlpha = 1;
  ctx.letterSpacing = "0px";
}
