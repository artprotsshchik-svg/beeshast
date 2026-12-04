/**
 * Contrast ratio audit for Chunky Game UI semantic tokens (WCAG 2.1).
 * Run with: npx tsx scripts/contrast.ts
 */

interface TokenPair {
  name: string;
  fg: string;
  bg: string;
  minRatio: number;
  kind: 'text' | 'large';
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

const TOKEN_PAIRS: TokenPair[] = [
  { name: 'Primary ink (#FFF4D6) on Panel dark (#2B1A10)', fg: '#FFF4D6', bg: '#2B1A10', minRatio: 4.5, kind: 'text' },
  { name: 'Primary ink (#FFF4D6) on Panel light (#3A2415)', fg: '#FFF4D6', bg: '#3A2415', minRatio: 4.5, kind: 'text' },
  { name: 'Primary ink (#FFF4D6) on Card (#3B2616)', fg: '#FFF4D6', bg: '#3B2616', minRatio: 4.5, kind: 'text' },
  { name: 'Muted ink (#CDB68A) on Panel dark (#2B1A10)', fg: '#CDB68A', bg: '#2B1A10', minRatio: 4.5, kind: 'text' },
  { name: 'Muted ink (#CDB68A) on Panel light (#3A2415)', fg: '#CDB68A', bg: '#3A2415', minRatio: 4.5, kind: 'text' },
  { name: 'Muted ink (#CDB68A) on Card (#3B2616)', fg: '#CDB68A', bg: '#3B2616', minRatio: 4.5, kind: 'text' },
  { name: 'Gold accent (#FFC83D) on Card (#3B2616)', fg: '#FFC83D', bg: '#3B2616', minRatio: 4.5, kind: 'text' },
  { name: 'Green accent (#3DDC6B) on Card (#3B2616)', fg: '#3DDC6B', bg: '#3B2616', minRatio: 4.5, kind: 'text' },
  { name: 'Red accent (#FF5A5F) on Card (#3B2616)', fg: '#FF5A5F', bg: '#3B2616', minRatio: 4.5, kind: 'text' },
  { name: 'Blue accent (#4DB8FF) on Card (#3B2616)', fg: '#4DB8FF', bg: '#3B2616', minRatio: 4.5, kind: 'text' },
  { name: 'Rarity Common (#D6C3A5) on Card (#3B2616)', fg: '#D6C3A5', bg: '#3B2616', minRatio: 4.5, kind: 'text' },
  { name: 'Rarity Legendary (#38E8D0) on Card (#3B2616)', fg: '#38E8D0', bg: '#3B2616', minRatio: 4.5, kind: 'text' },
  { name: 'Rarity Mythic (#D58CFF) on Card (#3B2616)', fg: '#D58CFF', bg: '#3B2616', minRatio: 4.5, kind: 'text' },
  { name: 'Buy button ink (#1E1108) on Gold (#FFC83D)', fg: '#1E1108', bg: '#FFC83D', minRatio: 4.5, kind: 'text' },
  { name: 'Primary button ink (#0A2413) on Green (#3DDC6B)', fg: '#0A2413', bg: '#3DDC6B', minRatio: 4.5, kind: 'text' },
  { name: 'Danger button ink (#FFF4D6) on Red (#C92A30)', fg: '#FFF4D6', bg: '#C92A30', minRatio: 4.5, kind: 'text' },
  { name: 'Info button ink (#082236) on Blue (#4DB8FF)', fg: '#082236', bg: '#4DB8FF', minRatio: 4.5, kind: 'text' },
  { name: 'Disabled ink (#CDB68A) on Disabled (#4A3525)', fg: '#CDB68A', bg: '#4A3525', minRatio: 4.5, kind: 'text' },
  { name: 'Gold frame/large (#F5B731) on Panel (#2B1A10)', fg: '#F5B731', bg: '#2B1A10', minRatio: 3.0, kind: 'large' },
];

let failed = 0;
console.log('Chunky Game UI Token Contrast Audit:');
console.log('--------------------------------------------------------------------------');
for (const pair of TOKEN_PAIRS) {
  const ratio = contrastRatio(pair.fg, pair.bg);
  const ok = ratio >= pair.minRatio;
  if (!ok) failed++;
  const status = ok ? 'PASS' : 'FAIL';
  console.log(
    `[${status}] ${ratio.toFixed(2)}:1 (min ${pair.minRatio}:1 ${pair.kind}) | ${pair.name}`,
  );
}
console.log('--------------------------------------------------------------------------');
if (failed > 0) {
  console.error(`Contrast audit failed: ${failed} pair(s) below threshold.`);
  process.exit(1);
}
console.log(`All ${TOKEN_PAIRS.length} token pairs passed WCAG contrast checks.`);
