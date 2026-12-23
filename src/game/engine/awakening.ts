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

const stillAccent = { slide: 0, pitch: 0 };

// Transient lateral movement and nod in skewer space. Never saved to DNA.
export function awakeningAccent(id: StudioBaseId, progress: number) {
  if (!(progress > 0 && progress < 1)) return stillAccent;
  const phase = progress * Math.PI;
  const envelope = Math.sin(phase) ** 2;
  const wave = (frequency: number, offset = 0) => Math.sin(phase * frequency + offset);
  const move = (slide: number, pitch: number) => ({ slide: slide * envelope, pitch: pitch * envelope });
  switch (id) {
    case 'carp': return move(.24*wave(3), .22*wave(2));
    case 'lotus': return move(0, -.12*wave(1));
    case 'dragon': return move(.26*wave(4), -.18*wave(4,1));
    case 'cat': return move(.1*wave(2), .21*wave(3,.6));
    case 'dragonfly': return move(.27*wave(3), .09*wave(10));
    case 'rabbit': return move(.11*wave(4), -.23*wave(4,.7));
    case 'phoenix': return move(.18*wave(2), -.26*wave(1));
    case 'buffalo': return move(.04*wave(2), .31*wave(1));
    case 'teu': return move(.15*wave(5), .18*wave(6));
    case 'monkey': return move(.21*wave(3,1), .26*wave(5));
    case 'maneki': return move(.08, .15*wave(6));
    case 'haetae': return move(.05*wave(3), -.24*wave(2));
    case 'panda': return move(.19*wave(2), .17*wave(1));
    case 'rooster': return move(.06*wave(6), -.32*wave(3,3));
    case 'matryoshka': return move(.1*wave(3), .13*wave(2));
    case 'elephant': return move(.13*wave(2), -.21*wave(2,.7));
    case 'axolotl': return move(.19*wave(5), .09*wave(4));
    case 'bastet': return move(-.06, -.16*wave(1));
    case 'giong': return move(.19*wave(2,1), -.17*wave(6));
    case 'turtle': return move(-.12*wave(1), .11*wave(2));
    case 'daruma': return move(.07*wave(6), .27*wave(5));
    case 'llama': return move(.11*wave(4,1), -.19*wave(3));
  }
}
