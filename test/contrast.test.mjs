// Checks that mood labels stay readable (WCAG AA 4.5:1) on their chip backgrounds in both themes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOODS, THEME_BG } from '../public/moods.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v * t + b[i] * (1 - t))); // t = share of a
const lum = (rgb) => {
  const [r, g, b] = rgb.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

for (const [key, m] of Object.entries(MOODS)) {
  for (const theme of ['day', 'night']) {
    test(`${m.label} label is readable in ${theme} theme`, () => {
      // Chips are drawn as the mood colour at 14% over the card background.
      const bg = mix(hex(m.color), hex(THEME_BG[theme]), 0.14);
      const r = ratio(hex(m[theme]), bg);
      assert.ok(r >= 4.5, `${key} ${theme}: ${r.toFixed(2)}:1`);
    });
  }
}

test('badge text on lantern colour is readable in both themes', () => {
  assert.ok(ratio(hex('#1a0f00'), hex('#ffb547')) >= 4.5, 'night badge');
  assert.ok(ratio(hex('#ffffff'), hex('#9a4a07')) >= 4.5, 'day badge');
});
