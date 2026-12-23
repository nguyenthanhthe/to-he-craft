// Model-space centimetres (hundredths of one scene unit), never screen pixels.
// The first tuple holds left reach/drop and right reach/drop. Each following
// tuple is one scale: azimuth, height, half-width and slant, in byte ranges.
export type CarpMark = [number, number, number, number];
export type CarpForm = [CarpMark, ...CarpMark[]];
export type CarpTool = 'tail' | 'scale' | 'turn';
export const SCALE_LIMIT = 12;
const clamp = (n: number, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, n)));

export function readCarpForm(raw: unknown): CarpForm | undefined {
  if (!Array.isArray(raw) || !raw.length || raw.length > SCALE_LIMIT + 1) return;
  const form: CarpMark[] = [];
  for (const row of raw) {
    if (!Array.isArray(row) || row.length !== 4) return;
    const [a,b,c,d] = row;
    if (![a,b,c,d].every(n => Number.isInteger(n) && n >= 0 && n <= 255)) return;
    if (!form.length) {
      if (a < 18 || a > 76 || b < 17 || b > 66 || c < 18 || c > 76 || d < 17 || d > 66) return;
    } else if (b > 64 || c < 6 || c > 15 || d > 100) return;
    form.push([a,b,c,d]);
  }
  return form as CarpForm;
}

export function guidedTail(dx: number, dy: number): CarpMark {
  const lean = clamp(dx * 220, -15, 15);
  const drop = clamp(dy * 220, 24, 54);
  return [42-lean, Math.round(drop-lean/3), 42+lean, Math.round(drop+lean/3)];
}

export function pullTail(start: CarpMark, side: -1 | 1, dx: number, dy: number): CarpMark {
  const next: CarpMark = [...start];
  const i = side < 0 ? 0 : 2;
  next[i] = clamp(start[i] + side*dx*100, 18, 76);
  next[i+1] = clamp(start[i+1] - dy*100, 17, 66);
  return next;
}

export function stampScale(form: CarpForm, angle: number, y: number, width: number, tilt: number): CarpForm {
  if (form.length > SCALE_LIMIT || y < -.34 || y > .30 ||
      ![angle,y,width,tilt].every(Number.isFinite)) return form;
  const mark: CarpMark = [clamp((angle/Math.PI+1)*127.5,0,255), clamp(34+y*100,0,64),
    clamp(width*100,6,15), clamp(50+tilt*100,0,100)];
  // Reject accidental double taps, including across the rear seam.
  for (const prior of form.slice(1)) {
    const gap = Math.abs(prior[0]-mark[0]);
    if (Math.hypot(Math.min(gap,255-gap), prior[1]-mark[1]) < 5) return form;
  }
  return [...form,mark];
}
