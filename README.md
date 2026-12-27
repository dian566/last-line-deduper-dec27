# Last-Line Deduper: fastest Node 22 dedup

[![make.fun bounty](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=last-line-deduper-dec27)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/dian566/last-line-deduper-dec27/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=last-line-deduper-dec27)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/dian566/last-line-deduper-dec27/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=last-line-deduper-dec27)

Entry for the make.fun bounty "Last-Line Deduper: fastest Node 22 dedup":
collapse duplicate lines keeping each distinct line once, at its last
occurrence, output ordered by those last occurrences, byte-exact.

`main.ts` (Node 22, no dependencies) reads the only file in `/input`,
writes `/output/<id>.out`, and works on the raw Buffer: one forward scan
records line starts and a 32-bit hash per line, a reverse pass through an
open-addressing hash table keeps last occurrences (full byte comparison on
every hash hit), and kept lines are emitted in forward order. A single-line
file is copied through without hashing.

## License

MIT
