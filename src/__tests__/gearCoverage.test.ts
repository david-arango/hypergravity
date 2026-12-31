import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FighterAvatarSVG, applyLineageSilhouette, getPhysiqueSpec } from '../components/avatar/FighterAvatarSVG';
import { COSMETICS_BY_SLOT } from '../data/cosmeticsCatalog';
import {
  LINEAGES,
  STARTER_APPEARANCE,
  getPhysiqueTier,
} from '../utils/progressionMath';

type LineageId = keyof typeof LINEAGES;

const ALL_LINEAGES = Object.keys(LINEAGES) as LineageId[];

const W = 280;
const H = 340;
const SENTINEL_SKIN = '#ff00ff';

interface Pt {
  x: number;
  y: number;
}

function parseAttrs(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([a-zA-Z0-9_-]+)="([^"]*)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(tag)) !== null) {
    attrs[m[1]] = m[2];
  }
  return attrs;
}

function distToSegmentSq(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return (px - ax) ** 2 + (py - ay) ** 2;
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return (px - cx) ** 2 + (py - cy) ** 2;
}

function strokePolyline(
  buf: Uint8Array,
  pts: Pt[],
  closed: boolean,
  radius: number,
  val: number
) {
  if (pts.length < 2) return;
  const rSq = radius * radius;
  let minX = W;
  let maxX = 0;
  let minY = H;
  let maxY = 0;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const x0 = Math.max(0, Math.floor(minX - radius - 1));
  const x1 = Math.min(W - 1, Math.ceil(maxX + radius + 1));
  const y0 = Math.max(0, Math.floor(minY - radius - 1));
  const y1 = Math.min(H - 1, Math.ceil(maxY + radius + 1));

  const segCount = closed ? pts.length : pts.length - 1;
  for (let y = y0; y <= y1; y++) {
    const py = y + 0.5;
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5;
      for (let i = 0; i < segCount; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        if (distToSegmentSq(px, py, a.x, a.y, b.x, b.y) <= rSq) {
          buf[y * W + x] = val;
          break;
        }
      }
    }
  }
}

function fillPolygons(buf: Uint8Array, subpaths: Pt[][], val: number) {
  for (const pts of subpaths) {
    if (pts.length < 3) continue;
    let minX = W;
    let maxX = 0;
    let minY = H;
    let maxY = 0;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const x0 = Math.max(0, Math.floor(minX));
    const x1 = Math.min(W - 1, Math.ceil(maxX));
    const y0 = Math.max(0, Math.floor(minY));
    const y1 = Math.min(H - 1, Math.ceil(maxY));

    for (let y = y0; y <= y1; y++) {
      const py = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        if ((a.y <= py && b.y > py) || (b.y <= py && a.y > py)) {
          xs.push(a.x + ((py - a.y) * (b.x - a.x)) / (b.y - a.y));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const sx = Math.max(x0, Math.ceil(xs[k] - 0.5));
        const ex = Math.min(x1, Math.floor(xs[k + 1] - 0.5));
        for (let x = sx; x <= ex; x++) {
          buf[y * W + x] = val;
        }
      }
    }
  }
}

function parseSvgPath(d: string): { subpaths: Pt[][]; closed: boolean[] } {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g) ?? [];
  const subpaths: Pt[][] = [];
  const closed: boolean[] = [];
  let cur: Pt[] = [];
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let cmd = '';
  let idx = 0;

  const nextNum = () => parseFloat(tokens[idx++]);
  const isNum = () => idx < tokens.length && !/^[a-zA-Z]$/.test(tokens[idx]);

  while (idx < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[idx])) {
      cmd = tokens[idx++];
      if (cmd === 'Z' || cmd === 'z') {
        if (cur.length > 0) {
          subpaths.push(cur);
          closed.push(true);
          cur = [];
        }
        cx = sx;
        cy = sy;
        continue;
      }
    }
    if (!isNum()) continue;

    switch (cmd) {
      case 'M':
      case 'm': {
        if (cur.length > 0) {
          subpaths.push(cur);
          closed.push(false);
        }
        const x = nextNum() + (cmd === 'm' ? cx : 0);
        const y = nextNum() + (cmd === 'm' ? cy : 0);
        cx = x;
        cy = y;
        sx = x;
        sy = y;
        cur = [{ x, y }];
        cmd = cmd === 'm' ? 'l' : 'L';
        break;
      }
      case 'L':
      case 'l': {
        const x = nextNum() + (cmd === 'l' ? cx : 0);
        const y = nextNum() + (cmd === 'l' ? cy : 0);
        cx = x;
        cy = y;
        cur.push({ x, y });
        break;
      }
      case 'H':
      case 'h': {
        cx = nextNum() + (cmd === 'h' ? cx : 0);
        cur.push({ x: cx, y: cy });
        break;
      }
      case 'V':
      case 'v': {
        cy = nextNum() + (cmd === 'v' ? cy : 0);
        cur.push({ x: cx, y: cy });
        break;
      }
      case 'Q':
      case 'q': {
        const qx = nextNum() + (cmd === 'q' ? cx : 0);
        const qy = nextNum() + (cmd === 'q' ? cy : 0);
        const x = nextNum() + (cmd === 'q' ? cx : 0);
        const y = nextNum() + (cmd === 'q' ? cy : 0);
        const steps = 10;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const mt = 1 - t;
          cur.push({
            x: mt * mt * cx + 2 * mt * t * qx + t * t * x,
            y: mt * mt * cy + 2 * mt * t * qy + t * t * y,
          });
        }
        cx = x;
        cy = y;
        break;
      }
      case 'C':
      case 'c': {
        const x1 = nextNum() + (cmd === 'c' ? cx : 0);
        const y1 = nextNum() + (cmd === 'c' ? cy : 0);
        const x2 = nextNum() + (cmd === 'c' ? cx : 0);
        const y2 = nextNum() + (cmd === 'c' ? cy : 0);
        const x = nextNum() + (cmd === 'c' ? cx : 0);
        const y = nextNum() + (cmd === 'c' ? cy : 0);
        const steps = 12;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const mt = 1 - t;
          cur.push({
            x: mt ** 3 * cx + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t ** 3 * x,
            y: mt ** 3 * cy + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t ** 3 * y,
          });
        }
        cx = x;
        cy = y;
        break;
      }
      default:
        idx++;
        break;
    }
  }
  if (cur.length > 0) {
    subpaths.push(cur);
    closed.push(false);
  }
  return { subpaths, closed };
}

function rasterizeAvatar(svgMarkup: string): Uint8Array {
  const buf = new Uint8Array(W * H);
  // Strip <defs>...</defs> and aura/dust decorative layers so only character + gear remain
  const cleaned = svgMarkup.replace(/<defs>[\s\S]*?<\/defs>/g, '');
  const tagRe = /<(path|circle|ellipse|rect|polygon|line)\b[^>]*>/g;
  let m: RegExpExecArray | null;

  while ((m = tagRe.exec(cleaned)) !== null) {
    const tagName = m[1];
    const attrs = parseAttrs(m[0]);
    const opacity = attrs.opacity !== undefined ? parseFloat(attrs.opacity) : 1;
    if (opacity < 0.95) continue; // semi-transparent shadows/auras do not count as opaque coverage

    const fill = attrs.fill ?? 'black';
    const stroke = attrs.stroke ?? 'none';
    const sw = attrs['stroke-width'] ? parseFloat(attrs['stroke-width']) : 1;

    const fillVal = fill === 'none' || fill.startsWith('url(') ? 0 : fill.toLowerCase() === SENTINEL_SKIN ? 1 : 2;
    const strokeVal = stroke === 'none' || stroke.startsWith('url(') ? 0 : stroke.toLowerCase() === SENTINEL_SKIN ? 1 : 2;
    if (fillVal === 0 && strokeVal === 0) continue;

    if (tagName === 'path' && attrs.d) {
      const { subpaths, closed } = parseSvgPath(attrs.d);
      if (attrs.transform) {
        const rotMatch = attrs.transform.match(/rotate\(\s*([-+\d.]+)\s+([-+\d.]+)\s+([-+\d.]+)\s*\)/);
        if (rotMatch) {
          const rad = (parseFloat(rotMatch[1]) * Math.PI) / 180;
          const rcx = parseFloat(rotMatch[2]);
          const rcy = parseFloat(rotMatch[3]);
          const cosA = Math.cos(rad);
          const sinA = Math.sin(rad);
          for (const sp of subpaths) {
            for (const p of sp) {
              const dx = p.x - rcx;
              const dy = p.y - rcy;
              p.x = rcx + dx * cosA - dy * sinA;
              p.y = rcy + dx * sinA + dy * cosA;
            }
          }
        }
      }
      if (fillVal > 0) fillPolygons(buf, subpaths, fillVal);
      if (strokeVal > 0) {
        for (let i = 0; i < subpaths.length; i++) {
          strokePolyline(buf, subpaths[i], closed[i], sw / 2, strokeVal);
        }
      }
    } else if (tagName === 'circle') {
      const cx = parseFloat(attrs.cx || '0');
      const cy = parseFloat(attrs.cy || '0');
      const r = parseFloat(attrs.r || '0');
      const outerR = strokeVal > 0 ? r + sw / 2 : r;
      const x0 = Math.max(0, Math.floor(cx - outerR - 1));
      const x1 = Math.min(W - 1, Math.ceil(cx + outerR + 1));
      const y0 = Math.max(0, Math.floor(cy - outerR - 1));
      const y1 = Math.min(H - 1, Math.ceil(cy + outerR + 1));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
          if (fillVal > 0 && d <= r) buf[y * W + x] = fillVal;
          if (strokeVal > 0 && Math.abs(d - r) <= sw / 2) buf[y * W + x] = strokeVal;
        }
      }
    } else if (tagName === 'ellipse') {
      const cx = parseFloat(attrs.cx || '0');
      const cy = parseFloat(attrs.cy || '0');
      const rx = parseFloat(attrs.rx || '0');
      const ry = parseFloat(attrs.ry || '0');
      if (rx <= 0 || ry <= 0) continue;
      const x0 = Math.max(0, Math.floor(cx - rx - sw));
      const x1 = Math.min(W - 1, Math.ceil(cx + rx + sw));
      const y0 = Math.max(0, Math.floor(cy - ry - sw));
      const y1 = Math.min(H - 1, Math.ceil(cy + ry + sw));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const nx = (x + 0.5 - cx) / rx;
          const ny = (y + 0.5 - cy) / ry;
          const e = nx * nx + ny * ny;
          if (fillVal > 0 && e <= 1) buf[y * W + x] = fillVal;
          if (strokeVal > 0 && Math.abs(Math.sqrt(e) - 1) * Math.min(rx, ry) <= sw / 2) {
            buf[y * W + x] = strokeVal;
          }
        }
      }
    } else if (tagName === 'rect') {
      const rx = parseFloat(attrs.x || '0');
      const ry = parseFloat(attrs.y || '0');
      const rw = parseFloat(attrs.width || '0');
      const rh = parseFloat(attrs.height || '0');
      const pts: Pt[] = [
        { x: rx, y: ry },
        { x: rx + rw, y: ry },
        { x: rx + rw, y: ry + rh },
        { x: rx, y: ry + rh },
      ];
      if (fillVal > 0) fillPolygons(buf, [pts], fillVal);
      if (strokeVal > 0) strokePolyline(buf, pts, true, sw / 2, strokeVal);
    } else if (tagName === 'polygon' && attrs.points) {
      const nums = attrs.points.trim().split(/[\s,]+/).map(Number);
      const pts: Pt[] = [];
      for (let i = 0; i + 1 < nums.length; i += 2) pts.push({ x: nums[i], y: nums[i + 1] });
      if (fillVal > 0) fillPolygons(buf, [pts], fillVal);
      if (strokeVal > 0) strokePolyline(buf, pts, true, sw / 2, strokeVal);
    } else if (tagName === 'line') {
      const pts: Pt[] = [
        { x: parseFloat(attrs.x1 || '0'), y: parseFloat(attrs.y1 || '0') },
        { x: parseFloat(attrs.x2 || '0'), y: parseFloat(attrs.y2 || '0') },
      ];
      if (strokeVal > 0) strokePolyline(buf, pts, false, sw / 2, strokeVal);
    }
  }
  return buf;
}

function renderAvatarPixels(
  lineage: LineageId,
  level: number,
  overrides: { topId?: string; bottomId?: string; bootsId?: string }
): Uint8Array {
  const base = STARTER_APPEARANCE[lineage];
  const markup = renderToStaticMarkup(
    React.createElement(FighterAvatarSVG, {
      lineage,
      level,
      bodyOutlineColor: SENTINEL_SKIN,
      appearance: {
        ...base,
        skinColor: SENTINEL_SKIN,
        accessoryId: 'acc_none',
        tailEnabled: false,
        ...overrides,
      },
    })
  );
  return rasterizeAvatar(markup);
}

function findExposedInBox(buf: Uint8Array, x0: number, y0: number, x1: number, y1: number): Pt[] {
  const pts: Pt[] = [];
  const cx0 = Math.max(0, Math.floor(x0));
  const cx1 = Math.min(W - 1, Math.floor(x1));
  const cy0 = Math.max(0, Math.floor(y0));
  const cy1 = Math.min(H - 1, Math.floor(y1));
  for (let y = cy0; y <= cy1; y++) {
    for (let x = cx0; x <= cx1; x++) {
      if (buf[y * W + x] === 1) pts.push({ x, y });
    }
  }
  return pts;
}

function countExposedInBox(buf: Uint8Array, x0: number, y0: number, x1: number, y1: number): number {
  return findExposedInBox(buf, x0, y0, x1, y1).length;
}

function countExposedInCircle(buf: Uint8Array, cx: number, cy: number, r: number): number {
  let count = 0;
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(W - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(H - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r && buf[y * W + x] === 1) {
        count++;
      }
    }
  }
  return count;
}

const SLEEVED_OR_PAULDRON_TOPS = new Set([
  'top_dojo_gi',
  'top_weighted_gi',
  'top_veridian_tunic',
  'top_cyber_weave',
  'top_frost_lamellar',
  'top_starforge_cuirass',
  'top_vanguard_armor',
  'top_slacker_tracksuit',
  'top_royal_suit',
]);

const FULL_SLEEVE_TOPS = new Set([
  'top_cyber_weave',
  'top_slacker_tracksuit',
  'top_royal_suit',
]);

describe('Gear pixel-level skin coverage across all lineages', () => {
  const testLevels = [1, 100];

  it('every top covers 100% of traps, chest/torso, and (where sleeved/armored) shoulders & arms', () => {
    for (const lineage of ALL_LINEAGES) {
      for (const level of testLevels) {
        const tier = getPhysiqueTier(level);
        const spec = applyLineageSilhouette(getPhysiqueSpec(tier.tier, false), lineage);
        const CX = 140;
        const shY = spec.shoulderY;
        const shX = spec.shoulderW;
        const trapY = 112.5 - spec.trapLift * 0.45;
        const waistY = 188;
        const lShoulder = { x: CX - shX * 0.94, y: shY + 4 };
        const rShoulder = { x: CX + shX * 0.94, y: shY + 4 };

        for (const top of COSMETICS_BY_SLOT.top) {
          const buf = renderAvatarPixels(lineage, level, { topId: top.id });

          // 1. Traps: left and right trap zones above shoulders (excluding bare deltoid cap on sleeveless tops)
          const isSleeveless = !SLEEVED_OR_PAULDRON_TOPS.has(top.id);
          const leftTrapExposed = findExposedInBox(
            buf,
            CX - shX * 0.58,
            trapY + 3,
            CX - spec.neckW - 4,
            shY
          ).filter((p) => !isSleeveless || Math.hypot(p.x + 0.5 - lShoulder.x, p.y + 0.5 - lShoulder.y) > spec.deltR + 3.5);
          const rightTrapExposed = findExposedInBox(
            buf,
            CX + spec.neckW + 4,
            trapY + 3,
            CX + shX * 0.58,
            shY
          ).filter((p) => !isSleeveless || Math.hypot(p.x + 0.5 - rShoulder.x, p.y + 0.5 - rShoulder.y) > spec.deltR + 3.5);
          expect(
            leftTrapExposed,
            `${lineage} Lv${level} ${top.id} left trap exposed (${JSON.stringify(leftTrapExposed.slice(0, 5))})`
          ).toEqual([]);
          expect(
            rightTrapExposed,
            `${lineage} Lv${level} ${top.id} right trap exposed (${JSON.stringify(rightTrapExposed.slice(0, 5))})`
          ).toEqual([]);

          // 2. Torso / Chest below neckline down to waist
          const torsoExposed = countExposedInBox(
            buf,
            CX - spec.waistW + 3,
            shY + 18,
            CX + spec.waistW - 3,
            waistY - 2
          );
          expect(torsoExposed, `${lineage} Lv${level} ${top.id} torso exposed`).toBe(0);

          // 3. Shoulders (deltoid caps + body ink outline) for sleeved or pauldroned tops
          if (SLEEVED_OR_PAULDRON_TOPS.has(top.id)) {
            const leftShoulderExposed = countExposedInCircle(buf, lShoulder.x, lShoulder.y, spec.deltR + 3);
            const rightShoulderExposed = countExposedInCircle(buf, rShoulder.x, rShoulder.y, spec.deltR + 3);
            expect(leftShoulderExposed, `${lineage} Lv${level} ${top.id} left shoulder exposed`).toBe(0);
            expect(rightShoulderExposed, `${lineage} Lv${level} ${top.id} right shoulder exposed`).toBe(0);
          }

          // 4. Full arms for long-sleeve tops
          if (FULL_SLEEVE_TOPS.has(top.id)) {
            const lElbow = { x: CX - shX - 10, y: shY + 36 };
            const rElbow = { x: CX + shX + 10, y: shY + 36 };
            const leftArmExposed = countExposedInCircle(buf, lElbow.x, lElbow.y, spec.bicepR * 0.75);
            const rightArmExposed = countExposedInCircle(buf, rElbow.x, rElbow.y, spec.bicepR * 0.75);
            expect(leftArmExposed, `${lineage} Lv${level} ${top.id} left arm exposed`).toBe(0);
            expect(rightArmExposed, `${lineage} Lv${level} ${top.id} right arm exposed`).toBe(0);
          }
        }
      }
    }
  });

  it('every bottom covers 100% of pelvis, thighs, and shins', () => {
    for (const lineage of ALL_LINEAGES) {
      for (const level of testLevels) {
        const tier = getPhysiqueTier(level);
        const spec = applyLineageSilhouette(getPhysiqueSpec(tier.tier, false), lineage);
        const CX = 140;
        const hipY = 198;
        const lKneeX = CX - spec.stanceSpread * 0.85;
        const rKneeX = CX + spec.stanceSpread * 0.85;

        for (const bottom of COSMETICS_BY_SLOT.bottom) {
          const buf = renderAvatarPixels(lineage, level, { bottomId: bottom.id });

          const pelvisExposed = countExposedInBox(buf, CX - spec.hipW + 3, hipY + 2, CX + spec.hipW - 3, 224);
          const leftLegExposed = countExposedInBox(buf, lKneeX - spec.calfW + 2, 225, lKneeX + spec.calfW - 2, 286);
          const rightLegExposed = countExposedInBox(buf, rKneeX - spec.calfW + 2, 225, rKneeX + spec.calfW - 2, 286);

          expect(pelvisExposed, `${lineage} Lv${level} ${bottom.id} pelvis exposed`).toBe(0);
          expect(leftLegExposed, `${lineage} Lv${level} ${bottom.id} left leg exposed`).toBe(0);
          expect(rightLegExposed, `${lineage} Lv${level} ${bottom.id} right leg exposed`).toBe(0);
        }
      }
    }
  });

  it('every boot covers 100% of ankles and feet', () => {
    for (const lineage of ALL_LINEAGES) {
      for (const level of testLevels) {
        const tier = getPhysiqueTier(level);
        const spec = applyLineageSilhouette(getPhysiqueSpec(tier.tier, false), lineage);
        const CX = 140;
        const lAnkleX = CX - spec.stanceSpread;
        const rAnkleX = CX + spec.stanceSpread;

        for (const boot of COSMETICS_BY_SLOT.boots) {
          const buf = renderAvatarPixels(lineage, level, { bootsId: boot.id });

          const leftFootExposed = countExposedInBox(buf, lAnkleX - 6, 294, lAnkleX + 6, 308);
          const rightFootExposed = countExposedInBox(buf, rAnkleX - 6, 294, rAnkleX + 6, 308);

          expect(leftFootExposed, `${lineage} Lv${level} ${boot.id} left foot exposed`).toBe(0);
          expect(rightFootExposed, `${lineage} Lv${level} ${boot.id} right foot exposed`).toBe(0);
        }
      }
    }
  });
});
