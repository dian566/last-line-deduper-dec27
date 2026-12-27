// Last-Line Deduper: keep each distinct line once, at its last occurrence,
// output ordered by those last occurrences. Byte-exact, LF is the only
// line terminator, so the whole job runs on the raw Buffer: one forward
// scan records every line's start offset and a 32-bit hash of its bytes,
// then a reverse pass through an open-addressing table keeps the first
// sighting from the end (that is the last occurrence) and drops the rest.
// Hash hits are always confirmed by comparing every byte, so lines that
// collide under the hash are still told apart.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + "/" + name);
const n = buf.length;
const outName = outDir + "/" + name.replace(/\.in$/, ".out");

// A file holding a single line is already deduplicated: copy it through
// (adding the trailing LF if it somehow lacks one) without hashing it.
const firstLf = buf.indexOf(10);
if (firstLf === -1 || firstLf === n - 1) {
  writeFileSync(outName, firstLf === n - 1 ? buf : Buffer.concat([buf, Buffer.from([10])]));
  process.exit(0);
}

// Forward scan: line starts + per-line hash in a single pass over bytes.
// Arrays are sized from the file (a line needs at least one byte plus its
// LF) so small tests do not pay to zero megabytes they never use.
const estimate = Math.min(1 << 20, (n >> 1) + 2);
let starts = new Int32Array(estimate);
let hashes = new Int32Array(estimate);
let count = 0;
let lineStart = 0;
let h = 0x9747b28c | 0;
for (let i = 0; i < n; i++) {
  const b = buf[i];
  if (b === 10) {
    let mixed = h ^ (i - lineStart);
    mixed ^= mixed >>> 16;
    mixed = Math.imul(mixed, 0x45d9f3b);
    mixed ^= mixed >>> 16;
    if (count === starts.length) {
      const biggerStarts = new Int32Array(count * 2);
      biggerStarts.set(starts);
      starts = biggerStarts;
      const biggerHashes = new Int32Array(count * 2);
      biggerHashes.set(hashes);
      hashes = biggerHashes;
    }
    starts[count] = lineStart;
    hashes[count] = mixed;
    count++;
    lineStart = i + 1;
    h = 0x9747b28c | 0;
  } else {
    h = Math.imul(h ^ b, 0x01000193);
  }
}
// A final line with no trailing LF still counts as a line.
if (lineStart < n) {
  let mixed = h ^ (n - lineStart);
  mixed ^= mixed >>> 16;
  mixed = Math.imul(mixed, 0x45d9f3b);
  mixed ^= mixed >>> 16;
  if (count === starts.length) {
    const biggerStarts = new Int32Array(count * 2);
    biggerStarts.set(starts);
    starts = biggerStarts;
    const biggerHashes = new Int32Array(count * 2);
    biggerHashes.set(hashes);
    hashes = biggerHashes;
  }
  starts[count] = lineStart;
  hashes[count] = mixed;
  count++;
}

// Reverse pass: first sighting from the end is the last occurrence. The
// table starts near the line count and doubles if distinct lines push the
// load past 70%, so duplicate-heavy tests keep a small, cache-friendly
// table while all-distinct tests still probe short chains.
const lastEnd = buf[n - 1] === 10 ? n - 1 : n;
let capacity = 1024;
while (capacity < count * 1.3) capacity <<= 1;
let table = new Int32Array(capacity).fill(-1);
let mask = capacity - 1;
const kept = new Int32Array(count);
let keptCount = 0;
let outLength = 0;
for (let i = count - 1; i >= 0; i--) {
  const s = starts[i];
  const end = i + 1 < count ? starts[i + 1] - 1 : lastEnd;
  const len = end - s;
  const hash = hashes[i];
  let slot = hash & mask;
  let duplicate = false;
  for (;;) {
    const other = table[slot];
    if (other === -1) {
      table[slot] = i;
      break;
    }
    if (hashes[other] === hash) {
      const otherStart = starts[other];
      const otherEnd = other + 1 < count ? starts[other + 1] - 1 : lastEnd;
      if (otherEnd - otherStart === len) {
        let equal = true;
        for (let j = 0; j < len; j++) {
          if (buf[s + j] !== buf[otherStart + j]) {
            equal = false;
            break;
          }
        }
        if (equal) {
          duplicate = true;
          break;
        }
      }
    }
    slot = (slot + 1) & mask;
  }
  if (!duplicate) {
    kept[keptCount++] = i;
    outLength += len + 1;
    if (keptCount > capacity * 0.7) {
      capacity <<= 1;
      mask = capacity - 1;
      const grown = new Int32Array(capacity).fill(-1);
      for (let k = 0; k < keptCount; k++) {
        const idx = kept[k];
        let slot2 = hashes[idx] & mask;
        while (grown[slot2] !== -1) slot2 = (slot2 + 1) & mask;
        grown[slot2] = idx;
      }
      table = grown;
    }
  }
}

// Emit kept lines in forward order (kept[] is reverse order). Short lines
// copy byte by byte; long ones go through Buffer.copy's memmove.
const out = Buffer.allocUnsafe(outLength);
let o = 0;
for (let i = keptCount - 1; i >= 0; i--) {
  const idx = kept[i];
  const s = starts[idx];
  const end = idx + 1 < count ? starts[idx + 1] - 1 : lastEnd;
  if (end - s > 32) {
    buf.copy(out, o, s, end);
    o += end - s;
  } else {
    for (let j = s; j < end; j++) out[o++] = buf[j];
  }
  out[o++] = 10;
}
writeFileSync(outName, out);
