// QR Code encoder (byte mode, error correction level M, versions 1-6).
//
// Self-contained on purpose: the check-in QR is generated in the resident's own
// browser from the opaque token, so the token is never sent to a third-party QR
// rendering service. No dependencies.
//
// The payload is written as UTF-8 bytes and the symbol carries no personal data
// — it is only the check-in token.

const EC_FORMAT_BITS_M = 0; // error correction level M = 0b00

// Level-M characteristics per version: total data codewords, EC codewords per
// block, and block count. At level M every block in these versions holds the
// same number of data codewords, so the interleaving below is uniform.
const LEVEL_M = {
  1: { dataCodewords: 16, ecPerBlock: 10, blocks: 1 },
  2: { dataCodewords: 28, ecPerBlock: 16, blocks: 1 },
  3: { dataCodewords: 44, ecPerBlock: 26, blocks: 1 },
  4: { dataCodewords: 64, ecPerBlock: 18, blocks: 2 },
  5: { dataCodewords: 86, ecPerBlock: 24, blocks: 2 },
  6: { dataCodewords: 108, ecPerBlock: 16, blocks: 4 },
};

const MAX_VERSION = 6;

// Galois field GF(256) for the QR primitive polynomial 0x11D.
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(function initField() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

// Generator polynomial for `degree` error correction codewords, coefficients
// excluding the leading term.
function ecDivisor(degree) {
  const result = new Array(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      result[j] = gfMul(result[j], root);
      if (j + 1 < degree) result[j] ^= result[j + 1];
    }
    root = gfMul(root, 2);
  }
  return result;
}

// Remainder of data / divisor — the Reed-Solomon error correction codewords.
function ecRemainder(data, divisor) {
  const result = new Array(divisor.length).fill(0);
  for (const byte of data) {
    const factor = byte ^ result.shift();
    result.push(0);
    for (let i = 0; i < divisor.length; i++) result[i] ^= gfMul(divisor[i], factor);
  }
  return result;
}

// Smallest version that fits the payload in byte mode.
function chooseVersion(byteLength) {
  for (let version = 1; version <= MAX_VERSION; version++) {
    const { dataCodewords } = LEVEL_M[version];
    // Two codewords of overhead: the 4-bit mode indicator and the 8-bit count.
    if (byteLength <= dataCodewords - 2) return version;
  }
  return null;
}

// Mode indicator + count + payload + terminator + padding.
function dataCodewords(bytes, version) {
  const capacityBits = LEVEL_M[version].dataCodewords * 8;
  const bits = [];
  const push = (value, length) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4); // byte mode
  push(bytes.length, 8); // character count (8 bits for versions 1-9)
  for (const byte of bytes) push(byte, 8);
  for (let i = 0; i < 4 && bits.length < capacityBits; i++) bits.push(0); // terminator
  while (bits.length % 8 !== 0) bits.push(0);
  const padding = [0xec, 0x11];
  for (let i = 0; bits.length < capacityBits; i++) push(padding[i % 2], 8);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let value = 0;
    for (let j = 0; j < 8; j++) value = (value << 1) | bits[i + j];
    codewords.push(value);
  }
  return codewords;
}

// Split into blocks, add error correction to each, then interleave.
function allCodewords(data, version) {
  const { ecPerBlock, blocks } = LEVEL_M[version];
  const divisor = ecDivisor(ecPerBlock);
  const perBlock = data.length / blocks;
  const dataBlocks = [];
  const ecBlocks = [];
  for (let i = 0; i < blocks; i++) {
    const block = data.slice(i * perBlock, (i + 1) * perBlock);
    dataBlocks.push(block);
    ecBlocks.push(ecRemainder(block, divisor));
  }
  const out = [];
  for (let i = 0; i < perBlock; i++) for (const block of dataBlocks) out.push(block[i]);
  for (let i = 0; i < ecPerBlock; i++) for (const block of ecBlocks) out.push(block[i]);
  return out;
}

// The eight data masks defined by the specification.
function maskAt(mask, x, y) {
  switch (mask) {
    case 0: return (x + y) % 2 === 0;
    case 1: return y % 2 === 0;
    case 2: return x % 3 === 0;
    case 3: return (x + y) % 3 === 0;
    case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
    case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    default: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
  }
}

// The 15 format bits, including error correction and the fixed mask pattern.
function formatBits(mask) {
  const data = (EC_FORMAT_BITS_M << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

/**
 * Build the QR symbol for `text` as a square matrix of booleans, where true is
 * a dark module. Throws when the payload is too large for the supported
 * versions.
 */
export function createQrMatrix(text) {
  const bytes = Array.from(new TextEncoder().encode(String(text)));
  const version = chooseVersion(bytes.length);
  if (!version) throw new Error('QR payload is too long');

  const size = version * 4 + 17;
  const codewords = allCodewords(dataCodewords(bytes, version), version);
  const modules = Array.from({ length: size }, () => new Array(size).fill(false));
  const isFunction = Array.from({ length: size }, () => new Array(size).fill(false));

  const setFunction = (x, y, dark) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    modules[y][x] = dark;
    isFunction[y][x] = true;
  };

  // Timing patterns (partly overwritten by the finder patterns below).
  for (let i = 0; i < size; i++) {
    setFunction(6, i, i % 2 === 0);
    setFunction(i, 6, i % 2 === 0);
  }

  // Finder patterns.
  const drawFinder = (cx, cy) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const distance = Math.max(Math.abs(dx), Math.abs(dy));
        setFunction(cx + dx, cy + dy, distance !== 2 && distance !== 4);
      }
    }
  };
  drawFinder(3, 3);
  drawFinder(size - 4, 3);
  drawFinder(3, size - 4);

  // Alignment patterns (version 2+), skipping the three finder corners.
  if (version > 1) {
    const centers = [6, size - 7];
    for (let i = 0; i < centers.length; i++) {
      for (let j = 0; j < centers.length; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === 1) || (i === 1 && j === 0)) continue;
        const cx = centers[i];
        const cy = centers[j];
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            setFunction(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
          }
        }
      }
    }
  }

  // Reserve the format information area; the real bits are written after masking.
  const drawFormatBits = (mask) => {
    const bits = formatBits(mask);
    const bit = (i) => ((bits >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) setFunction(8, i, bit(i));
    setFunction(8, 7, bit(6));
    setFunction(8, 8, bit(7));
    setFunction(7, 8, bit(8));
    for (let i = 9; i < 15; i++) setFunction(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) setFunction(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) setFunction(8, size - 15 + i, bit(i));
    setFunction(8, size - 8, true); // always dark
  };
  drawFormatBits(0);

  // Data, in two-module-wide columns from the bottom right, alternating upward
  // and downward and skipping the vertical timing column.
  const drawCodewords = () => {
    const totalBits = codewords.length * 8;
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!isFunction[y][x] && i < totalBits) {
            modules[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0;
            i++;
          }
        }
      }
    }
  };
  drawCodewords();

  const applyMask = (mask) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!isFunction[y][x] && maskAt(mask, x, y)) modules[y][x] = !modules[y][x];
      }
    }
  };

  // Penalty for the mask choice: long same-coloured runs, 2x2 blocks of one
  // colour, and an imbalanced proportion of dark modules.
  const penalty = () => {
    let score = 0;
    const runScore = (get) => {
      let total = 0;
      for (let a = 0; a < size; a++) {
        let run = 1;
        for (let b = 1; b < size; b++) {
          if (get(a, b) === get(a, b - 1)) {
            run++;
          } else {
            if (run >= 5) total += 3 + (run - 5);
            run = 1;
          }
        }
        if (run >= 5) total += 3 + (run - 5);
      }
      return total;
    };
    score += runScore((a, b) => modules[a][b]);
    score += runScore((a, b) => modules[b][a]);
    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const color = modules[y][x];
        if (color === modules[y][x + 1] && color === modules[y + 1][x] && color === modules[y + 1][x + 1]) score += 3;
      }
    }
    let dark = 0;
    for (const row of modules) for (const module of row) if (module) dark++;
    score += Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10;
    return score;
  };

  let bestMask = 0;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    applyMask(mask);
    drawFormatBits(mask);
    const score = penalty();
    if (score < bestScore) {
      bestScore = score;
      bestMask = mask;
    }
    applyMask(mask); // undo
  }
  applyMask(bestMask);
  drawFormatBits(bestMask);

  return modules;
}