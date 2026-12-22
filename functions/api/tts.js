/**
 * Tò He — Native Studio Neural TTS API (/api/tts) via Microsoft Edge Neural TTS v2 (Sec-MS-GEC v2).
 *
 * Replaces robotic browser/Google Web Speech API voices with crystal-clear 24kHz MP3 neural voices
 * across all 6 Festival languages (EN, KR, JP, FR, CN, RU) + Vietnamese (VI), with distinct
 * Peer vs Elder voice personas and Cloudflare Edge Cache (`caches.default`) for instant replay.
 *
 * GET  /api/tts?text=...&lang=en|kr|jp|fr|cn|ru|vi&role=peer|elder&rate=0.92
 * POST /api/tts { text, lang, role, rate }
 */

const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const CHROMIUM_FULL_VERSION = '143.0.3650.75';
const CHROMIUM_MAJOR_VERSION = '143';
const SEC_MS_GEC_VERSION = `2-${CHROMIUM_FULL_VERSION}`;
const EDGE_WSS_BASE = `https://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TRUSTED_CLIENT_TOKEN}`;
const WIN_EPOCH_SEC = 11644473600;
const MAX_TEXT_CHARS = 360;
const EDGE_TTS_TIMEOUT_MS = 8500;
const EDGE_TTS_TOTAL_BUDGET_MS = 12000;

const LANG_LOCALES = {
  en: 'en-US',
  kr: 'ko-KR',
  jp: 'ja-JP',
  fr: 'fr-FR',
  cn: 'zh-CN',
  ru: 'ru-RU',
  vi: 'vi-VN',
};

const VOICE_MAP = {
  en: {
    peer: [
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (en-US, EmmaMultilingualNeural)', shortName: 'en-US-EmmaMultilingualNeural', xmlLang: 'en-US' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (en-US, JennyNeural)', shortName: 'en-US-JennyNeural', xmlLang: 'en-US' },
    ],
    elder: [
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (en-GB, SoniaNeural)', shortName: 'en-GB-SoniaNeural', xmlLang: 'en-GB' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (en-US, BrianMultilingualNeural)', shortName: 'en-US-BrianMultilingualNeural', xmlLang: 'en-US' },
    ],
  },
  kr: {
    peer: [
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (ko-KR, SunHiNeural)', shortName: 'ko-KR-SunHiNeural', xmlLang: 'ko-KR' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (ko-KR, InJoonNeural)', shortName: 'ko-KR-InJoonNeural', xmlLang: 'ko-KR' },
    ],
    elder: [
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (ko-KR, InJoonNeural)', shortName: 'ko-KR-InJoonNeural', xmlLang: 'ko-KR' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (ko-KR, SunHiNeural)', shortName: 'ko-KR-SunHiNeural', xmlLang: 'ko-KR' },
    ],
  },
  jp: {
    peer: [
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (ja-JP, NanamiNeural)', shortName: 'ja-JP-NanamiNeural', xmlLang: 'ja-JP' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (ja-JP, KeitaNeural)', shortName: 'ja-JP-KeitaNeural', xmlLang: 'ja-JP' },
    ],
    elder: [
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (ja-JP, KeitaNeural)', shortName: 'ja-JP-KeitaNeural', xmlLang: 'ja-JP' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (ja-JP, NanamiNeural)', shortName: 'ja-JP-NanamiNeural', xmlLang: 'ja-JP' },
    ],
  },
  fr: {
    peer: [
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (fr-FR, DeniseNeural)', shortName: 'fr-FR-DeniseNeural', xmlLang: 'fr-FR' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (fr-FR, HenriNeural)', shortName: 'fr-FR-HenriNeural', xmlLang: 'fr-FR' },
    ],
    elder: [
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (fr-FR, HenriNeural)', shortName: 'fr-FR-HenriNeural', xmlLang: 'fr-FR' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (fr-FR, DeniseNeural)', shortName: 'fr-FR-DeniseNeural', xmlLang: 'fr-FR' },
    ],
  },
  cn: {
    peer: [
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (zh-CN, XiaoxiaoNeural)', shortName: 'zh-CN-XiaoxiaoNeural', xmlLang: 'zh-CN' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (zh-CN, YunxiNeural)', shortName: 'zh-CN-YunxiNeural', xmlLang: 'zh-CN' },
    ],
    elder: [
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (zh-CN, YunxiNeural)', shortName: 'zh-CN-YunxiNeural', xmlLang: 'zh-CN' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (zh-CN, XiaoxiaoNeural)', shortName: 'zh-CN-XiaoxiaoNeural', xmlLang: 'zh-CN' },
    ],
  },
  ru: {
    peer: [
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (ru-RU, SvetlanaNeural)', shortName: 'ru-RU-SvetlanaNeural', xmlLang: 'ru-RU' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (ru-RU, DmitryNeural)', shortName: 'ru-RU-DmitryNeural', xmlLang: 'ru-RU' },
    ],
    elder: [
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (ru-RU, DmitryNeural)', shortName: 'ru-RU-DmitryNeural', xmlLang: 'ru-RU' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (ru-RU, SvetlanaNeural)', shortName: 'ru-RU-SvetlanaNeural', xmlLang: 'ru-RU' },
    ],
  },
  vi: {
    peer: [
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (en-US, EmmaMultilingualNeural)', shortName: 'en-US-EmmaMultilingualNeural', xmlLang: 'en-US' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (vi-VN, HoaiMyNeural)', shortName: 'vi-VN-HoaiMyNeural', xmlLang: 'en-US' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (en-US, AvaMultilingualNeural)', shortName: 'en-US-AvaMultilingualNeural', xmlLang: 'en-US' },
    ],
    elder: [
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (en-US, BrianMultilingualNeural)', shortName: 'en-US-BrianMultilingualNeural', xmlLang: 'en-US' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (vi-VN, NamMinhNeural)', shortName: 'vi-VN-NamMinhNeural', xmlLang: 'en-US' },
      { voiceName: 'Microsoft Server Speech Text to Speech Voice (en-US, AndrewMultilingualNeural)', shortName: 'en-US-AndrewMultilingualNeural', xmlLang: 'en-US' },
    ],
  },
};

// ---------------------------------------------------------------------------
// Sec-MS-GEC v2 token generator (ported from rany2/edge-tts drm.py)
// ---------------------------------------------------------------------------

const SHA256_INITIAL = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];

const SHA256_STATE = [
  0xfd9fbea2, 0x91243ce7, 0xbe499094, 0xcd2e1e0a,
  0x6c006f49, 0x04bd35ab, 0xfeb0a7e4, 0x03effbd2,
];

const SHA256_SCHEDULE = [
  0xeb24bf9e, 0x1558691f, 0xa0c09ee2, 0x0cfa32ba,
  0xa622ee8c, 0xd1dd9491, 0xc0dd25a0, 0xf9e70ab6,
  0xf0c31573, 0x7058ce4e, 0x7188e606, 0x00e5ab33,
  0xd258b060, 0x72766564,
];

const SHA256_ROUND_CONSTANTS = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

const SHA256_ADJUSTMENT = 0xc9dc06a7;
const SHA256_BLOCK_CONSTANTS = [
  ...SHA256_ROUND_CONSTANTS.slice(0, 14),
  SHA256_ADJUSTMENT,
  ...SHA256_ROUND_CONSTANTS.slice(15),
];
const SHA256_SIGMA0_ADJUSTMENT = 0x059c0b80;
const SHA256_SIGMA1_ADJUSTMENT = 0x000b92c0;

const CS64_COEFFICIENTS = [
  [0xe82e91b1, 0xb32700d0], [0x44de24c6, 0x88dff51d], [0x3beb65bc, 0x29514038],
  [0xc89c5933, 0xb328cbdf], [0x8d1ec211, 0xd405b4d5], [0x314ef5d5, 0x26e55f3c],
  [0xe92491b1, 0x607801c6], [0xf0a5b9d5, 0x82b2c1fb], [0x06064cf3, 0xfa51a3da],
  [0xda79fa60, 0x207cc464], [0xbed20560, 0x3c3c74f3], [0x89f9c9f8, 0xd2d14b61],
  [0x35fa38c6, 0xbb04a2c1], [0xcb49e3c6, 0xc5626167],
];

const CS64_FACTOR = 0x82893933;
const CS64_ADJUSTMENT0 = 0xf2f90b1a;
const CS64_ADJUSTMENT1 = 0x0b1a0000;

function rotr32(v, n) {
  return ((v >>> n) | (v << (32 - n))) >>> 0;
}
function rol16(v) {
  return ((v << 16) | (v >>> 16)) >>> 0;
}
function sigma0(v) {
  return (rotr32(v, 7) ^ rotr32(v, 18) ^ (v >>> 3)) >>> 0;
}
function sigma1(v) {
  return (rotr32(v, 17) ^ rotr32(v, 19) ^ (v >>> 10)) >>> 0;
}

function sha256Rounds(state, words, firstRound = 0) {
  let [a, b, c, d, e, f, g, h] = state;
  const constants = firstRound === 14 ? SHA256_BLOCK_CONSTANTS : SHA256_ROUND_CONSTANTS;
  for (let i = firstRound; i < 64; i++) {
    const s1 = (rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25)) >>> 0;
    const ch = (g ^ (e & (f ^ g))) >>> 0;
    const t1 = (h + s1 + ch + constants[i] + words[i]) >>> 0;
    const s0 = (rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22)) >>> 0;
    const maj = ((a & b) | (c & (a | b))) >>> 0;
    const t2 = (s0 + maj) >>> 0;

    h = g; g = f; f = e;
    e = (d + t1) >>> 0;
    d = c; c = b; b = a;
    a = (t1 + t2) >>> 0;
  }
  return [a, b, c, d, e, f, g, h];
}

function expandSha256Schedule(words, firstWord = 16) {
  for (let i = firstWord; i < 64; i++) {
    words[i] = (sigma1(words[i - 2]) + words[i - 7] + sigma0(words[i - 15]) + words[i - 16]) >>> 0;
  }
}

function sha256Init(head7) {
  const words = new Array(64).fill(0);
  words[14] = ((head7[0] << 16) | (head7[1] << 8) | head7[2]) >>> 0;
  words[15] = ((head7[3] << 24) | (head7[4] << 16) | (head7[5] << 8) | head7[6]) >>> 0;

  for (let i = 16; i < 30; i++) {
    let val = SHA256_SCHEDULE[i - 16];
    if (i - 2 >= 14) {
      const s1 = sigma1(words[i - 2]);
      val = (val + (i === 16 ? (s1 ^ SHA256_SIGMA1_ADJUSTMENT) >>> 0 : s1)) >>> 0;
    }
    if (i - 7 >= 14) val = (val + words[i - 7]) >>> 0;
    if (i - 15 >= 14) {
      const s0 = sigma0(words[i - 15]);
      val = (val + (i === 29 ? (s0 ^ SHA256_SIGMA0_ADJUSTMENT) >>> 0 : s0)) >>> 0;
    }
    words[i] = val >>> 0;
  }

  words[30] =
    (sigma1(words[28]) + words[23] + sigma0(words[15]) + words[14] + SHA256_ADJUSTMENT - SHA256_ROUND_CONSTANTS[14]) >>> 0;

  expandSha256Schedule(words, 31);
  const working = sha256Rounds(SHA256_STATE, words, 14);
  return SHA256_INITIAL.map((x, idx) => (x + working[idx]) >>> 0);
}

function sha256DigestV2(data) {
  const length = 57 + data.length;
  const tail = data.subarray(7);
  const padZeros = (((55 - length) % 64) + 64) % 64;
  const padded = new Uint8Array(tail.length + 1 + padZeros + 8);
  padded.set(tail, 0);
  padded[tail.length] = 0x80;

  const bitLen = BigInt(length) * 8n;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Number((bitLen >> 32n) & 0xffffffffn), false);
  view.setUint32(padded.length - 4, Number(bitLen & 0xffffffffn), false);

  let state = sha256Init(data.subarray(0, 7));
  for (let offset = 0; offset < padded.length; offset += 64) {
    const words = new Array(64).fill(0);
    for (let i = 0; i < 16; i++) words[i] = view.getUint32(offset + i * 4, false);
    expandSha256Schedule(words, 16);
    const working = sha256Rounds(state, words, 0);
    state = state.map((x, idx) => (x + working[idx]) >>> 0);
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) outView.setUint32(i * 4, state[i], false);
  return out;
}

function wordsLe4Even(data) {
  const padLen = (4 - (data.length % 4)) % 4;
  const padded = new Uint8Array(data.length + padLen);
  padded.set(data, 0);
  const view = new DataView(padded.buffer);
  const words = [];
  for (let i = 0; i < padded.length; i += 4) words.push(view.getUint32(i, true));
  if (words.length % 2 === 1) words.push(0);
  return words;
}

function cs64DigestV2(data, digest) {
  const dv = new DataView(digest.buffer, digest.byteOffset, digest.byteLength);
  const keyA = (dv.getUint32(0, true) | 1) >>> 0;
  const keyB = (dv.getUint32(4, true) | 1) >>> 0;
  const factorA = Math.imul(keyA, CS64_FACTOR) >>> 0;
  const factorB = Math.imul(keyB, CS64_FACTOR) >>> 0;

  const terms = [];
  const offsets = [];
  for (let i = 0; i < CS64_COEFFICIENTS.length; i++) {
    const [coeff, off] = CS64_COEFFICIENTS[i];
    terms.push(Math.imul(coeff, i % 2 === 0 ? factorA : factorB) >>> 0);
    offsets.push(off);
  }

  const prefixed = new Uint8Array(data.length + 1);
  prefixed[0] = 0;
  prefixed.set(data, 1);
  const words = wordsLe4Even(prefixed);

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    let term = Math.imul(word, i % 2 === 0 ? keyA : keyB) >>> 0;
    let offset = Math.imul(rol16(word), i % 2 === 0 ? 0xef0569fb : 0xc31713db) >>> 0;
    if (i === 0) {
      term = (term + (Math.imul(CS64_ADJUSTMENT0, factorA) >>> 0)) >>> 0;
      offset = (offset + CS64_ADJUSTMENT1) >>> 0;
    }
    terms.push(term);
    offsets.push(offset);
  }

  let swapAcc = 0, swapLast = 0, state = 0, acc = 0;
  for (let i = 0; i < terms.length; i += 2) {
    const x = terms[i];
    const y = terms[i + 1];
    let t = rol16((offsets[i] + x) >>> 0);
    let q = Math.imul(t, 0x76f50f34) >>> 0;
    swapAcc = (swapAcc + (((Math.imul(rol16(q), 0xc3efea97) >>> 0) + q) >>> 0)) >>> 0;
    t = rol16((offsets[i + 1] + y) >>> 0);
    q = Math.imul(t, 0x1881ce3c) >>> 0;
    swapLast = ((Math.imul(rol16(q), 0x35bd1ec9) >>> 0) + q) >>> 0;
    swapAcc = (swapAcc + swapLast) >>> 0;

    state = ((Math.imul(state, keyA) >>> 0) + x) >>> 0;
    state = Math.imul(rol16(state), 0xcf98b111) >>> 0;
    state = Math.imul(rol16(state), 0x87085b9f) >>> 0;
    state = Math.imul(rol16(state), 0x12ceb96d) >>> 0;
    state = Math.imul(rol16(state), 0x257e1d83) >>> 0;
    acc = (acc + state) >>> 0;

    t = ((Math.imul(state, keyB) >>> 0) + y) >>> 0;
    t = Math.imul(rol16(t), 0xa27416f5) >>> 0;
    t = Math.imul(rol16(t), 0xd38396ff) >>> 0;
    state = Math.imul(rol16(Math.imul(rol16(t), 0x7c932b89) >>> 0), 0xbfa49f69) >>> 0;
    acc = (acc + state) >>> 0;
  }
  return [(swapLast ^ state) >>> 0, (swapAcc ^ acc) >>> 0];
}

function bytesToUpperHex(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, '0');
  return out.toUpperCase();
}

export function generateSecMsGecV2(unixSeconds = Date.now() / 1000) {
  const ticksSec = Math.floor(unixSeconds + WIN_EPOCH_SEC);
  const rounded = ticksSec - (ticksSec % 300);
  const ticks100ns = BigInt(rounded) * 10_000_000n;
  const input = new TextEncoder().encode(`${ticks100ns.toString()}${TRUSTED_CLIENT_TOKEN}`);
  const sha = sha256DigestV2(input);
  const [cs0, cs1] = cs64DigestV2(input, sha);
  const csBytes = new Uint8Array(8);
  const csView = new DataView(csBytes.buffer);
  csView.setUint32(0, cs0, true);
  csView.setUint32(4, cs1, true);
  return `${bytesToUpperHex(csBytes)}-${bytesToUpperHex(sha)}`;
}

function generateRandomHex(bytesLen) {
  const arr = new Uint8Array(bytesLen);
  crypto.getRandomValues(arr);
  return bytesToUpperHex(arr);
}

export function sanitizeTtsText(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[“”"«»]/g, '')
    .replace(/\s*·\s*/g, ', ')
    .replace(/\s*\+\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT_CHARS);
}

export function normalizeTtsLang(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'kr' || s.startsWith('ko')) return 'kr';
  if (s === 'jp' || s.startsWith('ja')) return 'jp';
  if (s === 'fr' || s.startsWith('fr')) return 'fr';
  if (s === 'cn' || s.startsWith('zh')) return 'cn';
  if (s === 'ru' || s.startsWith('ru')) return 'ru';
  if (s === 'vi' || s.startsWith('vi')) return 'vi';
  return 'en';
}

export function resolveNeuralVoiceCandidates(lang, role = 'peer') {
  const key = normalizeTtsLang(lang);
  const r = role === 'elder' ? 'elder' : 'peer';
  return VOICE_MAP[key]?.[r] ?? VOICE_MAP.en.peer;
}

function escapeXml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function rateToProsodyPercent(rate) {
  const n = Number(rate);
  const clamped = Number.isFinite(n) ? Math.min(1.25, Math.max(0.7, n)) : 0.94;
  const pct = Math.round((clamped - 1) * 100);
  return `${pct >= 0 ? '+' : ''}${pct}%`;
}

function dateToEdgeString(d = new Date()) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const pad = (n) => String(n).padStart(2, '0');
  return `${days[d.getUTCDay()]} ${months[d.getUTCMonth()]} ${pad(d.getUTCDate())} ${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} GMT+0000 (Coordinated Universal Time)`;
}

function streamEdgeAudio(ws, text, profile, rateStr, timeoutMs = EDGE_TTS_TIMEOUT_MS) {
  const requestId = generateRandomHex(16).toLowerCase();
  const timestamp = dateToEdgeString();
  const chunks = [];
  const pendingReads = [];

  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => finish(new Error('Edge TTS timeout')), Math.max(1, timeoutMs));

    const finish = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { ws.close(); } catch {}
      if (err) { reject(err); return; }
      Promise.all(pendingReads)
        .then(() => {
          const totalLen = chunks.reduce((sum, c) => sum + c.byteLength, 0);
          if (totalLen === 0) {
            reject(new Error('Edge TTS returned empty audio'));
            return;
          }
          const merged = new Uint8Array(totalLen);
          let offset = 0;
          for (const c of chunks) {
            merged.set(c, offset);
            offset += c.byteLength;
          }
          resolve(merged);
        })
        .catch((e) => reject(e instanceof Error ? e : new Error(String(e))));
    };

    const pushBinaryFrame = (buf) => {
      if (buf.byteLength < 2) return;
      const headerLen = (buf[0] << 8) | buf[1];
      const audioStart = 2 + headerLen;
      if (audioStart < buf.byteLength) chunks.push(buf.slice(audioStart));
    };

    ws.addEventListener('message', (event) => {
      if (typeof event.data === 'string') {
        if (event.data.includes('Path:turn.end')) finish();
        return;
      }
      if (event.data instanceof ArrayBuffer) {
        pushBinaryFrame(new Uint8Array(event.data));
      } else if (ArrayBuffer.isView(event.data)) {
        pushBinaryFrame(new Uint8Array(event.data.buffer, event.data.byteOffset, event.data.byteLength));
      } else if (typeof Blob !== 'undefined' && event.data instanceof Blob) {
        const idx = chunks.length;
        chunks.push(new Uint8Array(0));
        pendingReads.push(
          event.data.arrayBuffer().then((ab) => {
            const buf = new Uint8Array(ab);
            if (buf.byteLength < 2) return;
            const headerLen = (buf[0] << 8) | buf[1];
            const audioStart = 2 + headerLen;
            if (audioStart < buf.byteLength) chunks[idx] = buf.slice(audioStart);
          }),
        );
      }
    });

    ws.addEventListener('error', () => finish(new Error('Edge TTS WebSocket error')));
    ws.addEventListener('close', () => {
      if (chunks.length > 0) finish();
      else finish(new Error('Edge TTS WebSocket closed without audio'));
    });

    const configMsg =
      `X-Timestamp:${timestamp}\r\n` +
      `Content-Type:application/json; charset=utf-8\r\n` +
      `Path:speech.config\r\n\r\n` +
      JSON.stringify({
        context: {
          synthesis: {
            audio: {
              metadataoptions: { sentenceBoundaryEnabled: 'false', wordBoundaryEnabled: 'false' },
              outputFormat: 'audio-24khz-48kbitrate-mono-mp3',
            },
          },
        },
      }) +
      '\r\n';

    const ssml =
      `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${profile.xmlLang}'>` +
      `<voice name='${profile.voiceName}'>` +
      `<prosody pitch='+0Hz' rate='${rateStr}' volume='+0%'>${escapeXml(text)}</prosody>` +
      `</voice></speak>`;

    const ssmlMsg =
      `X-RequestId:${requestId}\r\n` +
      `Content-Type:application/ssml+xml\r\n` +
      `X-Timestamp:${timestamp}Z\r\n` +
      `Path:ssml\r\n\r\n` +
      ssml;

    ws.send(configMsg);
    ws.send(ssmlMsg);
  });
}

async function synthesizeEdgeTtsMp3(text, lang, role, rate) {
  const candidates = resolveNeuralVoiceCandidates(lang, role);
  const rateStr = rateToProsodyPercent(rate);
  const deadline = Date.now() + EDGE_TTS_TOTAL_BUDGET_MS;
  let clockSkewSec = 0;
  let lastErr = new Error('Edge TTS synthesis failed');

  for (const candidate of candidates) {
    const remaining = deadline - Date.now();
    if (remaining <= 800) break;

    try {
      const connId = generateRandomHex(16).toLowerCase();
      const muid = generateRandomHex(16);
      const secMsGec = generateSecMsGecV2(Date.now() / 1000 + clockSkewSec);
      const url =
        `${EDGE_WSS_BASE}&ConnectionId=${connId}` +
        `&Sec-MS-GEC=${secMsGec}&Sec-MS-GEC-Version=${SEC_MS_GEC_VERSION}`;

      const abortCtrl = new AbortController();
      const fetchTimer = setTimeout(() => abortCtrl.abort(), Math.min(EDGE_TTS_TIMEOUT_MS, remaining));
      let resp;
      try {
        resp = await fetch(url, {
          signal: abortCtrl.signal,
          headers: {
            Upgrade: 'websocket',
            Pragma: 'no-cache',
            'Cache-Control': 'no-cache',
            Origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
            'User-Agent': `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROMIUM_MAJOR_VERSION}.0.0.0 Safari/537.36 Edg/${CHROMIUM_MAJOR_VERSION}.0.0.0`,
            'Accept-Encoding': 'gzip, deflate, br, zstd',
            'Accept-Language': 'en-US,en;q=0.9',
            Cookie: `muid=${muid};`,
          },
        });
      } finally {
        clearTimeout(fetchTimer);
      }

      const ws = resp.webSocket;
      if (!ws) {
        const serverDate = resp.headers.get('Date');
        if (resp.status === 403 && serverDate) {
          const parsed = Date.parse(serverDate);
          if (!Number.isNaN(parsed)) clockSkewSec = (parsed - Date.now()) / 1000;
        }
        throw new Error(`Edge TTS WebSocket upgrade failed (HTTP ${resp.status})`);
      }

      try { ws.binaryType = 'arraybuffer'; } catch {}
      ws.accept();

      const mp3 = await streamEdgeAudio(
        ws,
        text,
        candidate,
        rateStr,
        Math.min(EDGE_TTS_TIMEOUT_MS, Math.max(1000, deadline - Date.now())),
      );
      return { mp3, voiceUsed: candidate.shortName, locale: LANG_LOCALES[normalizeTtsLang(lang)] || 'en-US' };
    } catch (err) {
      lastErr = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastErr;
}

// Per-IP cache-miss rate limiting (per Cloudflare Worker isolate).
// Defense in depth: configure a Cloudflare WAF Rate Limiting rule on `/api/tts`
// to protect against distributed floods across isolates/POPs.
const TTS_RATE_WINDOW_MS = 60 * 1000;
const TTS_RATE_LIMIT_MAX = 30;
const TTS_RATE_BUCKET_CAP = 500;
const ipBuckets = new Map();

function parseAllowedTtsOrigins(env) {
  const allowed = new Set();
  const raw = typeof env?.ALLOWED_TTS_ORIGINS === 'string' ? env.ALLOWED_TTS_ORIGINS : '';
  if (!raw.trim()) return allowed;
  for (const part of raw.split(',')) {
    const candidate = part.trim();
    if (!candidate || candidate === '*') continue;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        allowed.add(parsed.origin);
      }
    } catch {
      // Ignore malformed origin entries
    }
  }
  return allowed;
}

export function validateTtsOrigin(request, env) {
  if (!request) return { allowed: false, corsOrigin: null };
  const origin = request.headers.get('Origin');
  if (origin) {
    try {
      const reqUrl = new URL(request.url);
      const origUrl = new URL(origin);
      if (origUrl.protocol !== 'http:' && origUrl.protocol !== 'https:') {
        return { allowed: false, corsOrigin: null };
      }
      if (origUrl.origin === reqUrl.origin) {
        return { allowed: true, corsOrigin: origUrl.origin };
      }
      const allowlist = parseAllowedTtsOrigins(env);
      if (allowlist.has(origUrl.origin)) {
        return { allowed: true, corsOrigin: origUrl.origin };
      }
      return { allowed: false, corsOrigin: null };
    } catch {
      return { allowed: false, corsOrigin: null };
    }
  }

  // Same-origin GET requests from browsers may omit the Origin header;
  // reject explicit cross-site requests indicated by Sec-Fetch-Site.
  const secFetchSite = request.headers.get('Sec-Fetch-Site')?.trim().toLowerCase() || '';
  if (secFetchSite === 'cross-site') {
    return { allowed: false, corsOrigin: null };
  }
  return { allowed: true, corsOrigin: null };
}

function buildCorsHeaders(originCheck, includePreflight = false) {
  const headers = { Vary: 'Origin' };
  if (originCheck?.allowed && originCheck.corsOrigin) {
    headers['Access-Control-Allow-Origin'] = originCheck.corsOrigin;
  }
  if (includePreflight) {
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return headers;
}

function forbiddenOriginResponse() {
  return new Response(JSON.stringify({ error: 'Forbidden origin' }), {
    status: 403,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      Vary: 'Origin',
    },
  });
}

function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim().slice(0, 64);
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 64) || 'unknown';
  return 'unknown';
}

function checkRateLimit(ip, now = Date.now()) {
  if (ipBuckets.size > TTS_RATE_BUCKET_CAP) {
    for (const [key, entry] of ipBuckets.entries()) {
      if (now >= entry.resetAt) ipBuckets.delete(key);
    }
    if (ipBuckets.size > TTS_RATE_BUCKET_CAP) {
      const firstKey = ipBuckets.keys().next().value;
      if (firstKey !== undefined) ipBuckets.delete(firstKey);
    }
  }
  const existing = ipBuckets.get(ip);
  if (!existing || now >= existing.resetAt) {
    ipBuckets.set(ip, { count: 1, resetAt: now + TTS_RATE_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= TTS_RATE_LIMIT_MAX) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function withValidatedOriginHeaders(response, originCheck) {
  const headers = new Headers(response.headers);
  headers.delete('Access-Control-Allow-Origin');
  headers.set('Vary', 'Origin');
  if (originCheck?.allowed && originCheck.corsOrigin) {
    headers.set('Access-Control-Allow-Origin', originCheck.corsOrigin);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function onRequestOptions(context) {
  const originCheck = validateTtsOrigin(context?.request, context?.env);
  if (!originCheck.allowed) {
    return forbiddenOriginResponse();
  }
  return new Response(null, {
    status: 204,
    headers: buildCorsHeaders(originCheck, true),
  });
}

async function handleTtsRequest(request, env, textRaw, langRaw, roleRaw, rateRaw) {
  const originCheck = validateTtsOrigin(request, env);
  if (!originCheck.allowed) {
    return forbiddenOriginResponse();
  }
  const corsHeaders = buildCorsHeaders(originCheck);

  const text = sanitizeTtsText(textRaw);
  if (!text) {
    return new Response(JSON.stringify({ error: 'Missing text' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders },
    });
  }

  const lang = normalizeTtsLang(langRaw);
  const role = roleRaw === 'elder' ? 'elder' : 'peer';
  const rate = Number.isFinite(Number(rateRaw)) ? Number(rateRaw) : 0.94;

  // Cloudflare Edge Cache lookup for deterministic studio neural audio (<30ms hit)
  const reqUrl = new URL(request.url);
  const cacheUrl = new URL(reqUrl.origin + '/api/tts');
  cacheUrl.searchParams.set('v', '2');
  cacheUrl.searchParams.set('lang', lang);
  cacheUrl.searchParams.set('role', role);
  cacheUrl.searchParams.set('rate', String(Math.round(rate * 100) / 100));
  cacheUrl.searchParams.set('text', text);
  const cacheKey = new Request(cacheUrl.toString(), { method: 'GET' });

  const edgeCache = typeof caches !== 'undefined' ? caches.default : null;
  if (edgeCache) {
    const cached = await edgeCache.match(cacheKey);
    if (cached) return withValidatedOriginHeaders(cached, originCheck);
  }

  // Enforce per-IP rate limit only on cache misses so cached phrase playback stays fast
  const rateCheck = checkRateLimit(getClientIp(request), Date.now());
  if (!rateCheck.allowed) {
    return new Response(
      JSON.stringify({ error: 'Rate limit exceeded', retryAfterSec: rateCheck.retryAfterSec }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'Retry-After': String(rateCheck.retryAfterSec),
          ...corsHeaders,
        },
      },
    );
  }

  try {
    const { mp3, voiceUsed } = await synthesizeEdgeTtsMp3(text, lang, role, rate);
    const cacheableResponse = new Response(mp3, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(mp3.byteLength),
        'Cache-Control': 'public, max-age=86400, s-maxage=604800',
        'X-TTS-Provider': 'edge-neural-v2',
        'X-TTS-Voice': voiceUsed,
        Vary: 'Origin',
      },
    });
    if (edgeCache) {
      try { await edgeCache.put(cacheKey, cacheableResponse.clone()); } catch {}
    }
    return withValidatedOriginHeaders(cacheableResponse, originCheck);
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Neural TTS unavailable', detail: String(err?.message || err) }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...corsHeaders },
      },
    );
  }
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  return handleTtsRequest(
    context.request,
    context.env,
    url.searchParams.get('text') || '',
    url.searchParams.get('lang') || 'en',
    url.searchParams.get('role') || 'peer',
    url.searchParams.get('rate') || '0.94',
  );
}

export async function onRequestPost(context) {
  const originCheck = validateTtsOrigin(context.request, context.env);
  if (!originCheck.allowed) {
    return forbiddenOriginResponse();
  }
  try {
    const body = await context.request.json();
    return handleTtsRequest(
      context.request,
      context.env,
      body?.text || '',
      body?.lang || 'en',
      body?.role || 'peer',
      body?.rate ?? 0.94,
    );
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
      status: 400,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...buildCorsHeaders(originCheck),
      },
    });
  }
}
