import type { StudioBaseId } from '@/studio/worldCatalog';

// Five notes from a D pentatonic scale. Each motif also sets the gesture's
// yaw, upward spring, and number of oscillations over the 1.45s glaze trail.
type Motif = [notes: string, turn: number, lift: number, cycles: number];
const motifs: Record<StudioBaseId, Motif> = {
  carp:       ['02354', .34, .12, 1.5],
  lotus:      ['01234', .13, .06, .5],
  dragon:     ['02456', .42, .16, 1],
  cat:        ['21342', .22, .08, 1],
  dragonfly:  ['45654', .15, .19, 2.5],
  rabbit:     ['24254', .14, .21, 2],
  phoenix:    ['12356', .29, .23, .5],
  buffalo:    ['02010', .19, .04, .5],
  teu:        ['13253', .33, .09, 2],
  monkey:     ['24153', .37, .15, 2],
  maneki:     ['23432', .18, .09, 2],
  haetae:     ['03142', .28, .05, 1],
  panda:      ['10231', .21, .07, .5],
  rooster:    ['32564', .24, .14, 2],
  matryoshka: ['12321', .31, .08, 1.5],
  elephant:   ['01020', .23, .04, 1],
  axolotl:    ['35465', .26, .14, 1.5],
  bastet:     ['32431', .27, .055, .5],
  giong:      ['02464', .33, .18, 1],
  turtle:     ['21012', .14, .045, .5],
  daruma:     ['20242', .25, .105, 1.5],
  llama:      ['31453', .24, .13, 1],
};
const scale = [293.66, 329.63, 440, 493.88, 587.33, 659.25, 880];

export function awakeningNotes(id: StudioBaseId) {
  return Array.from(motifs[id][0], (n, i) => [[0, .12, .24, .46, .74][i], scale[Number(n)]]);
}

const resting = { turn: 0, lift: 0, lean: 0 };
export function awakeningPose(id: StudioBaseId, progress: number) {
  if (!(progress > 0 && progress < 1)) return resting;
  const [, turn, lift, cycles] = motifs[id];
  const arc = Math.sin(progress * Math.PI) ** 2;
  const wave = Math.sin(progress * Math.PI * 2 * cycles);
  return { turn: arc * turn * wave, lift: arc * lift * (.72 + .28 * wave),
    lean: arc * turn * .36 * Math.cos(progress * Math.PI * 2 * cycles) };
}
