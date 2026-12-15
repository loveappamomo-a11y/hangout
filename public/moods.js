// Asiaras moods. `color` paints lanterns and card edges; `day` and `night` are text colours
// chosen to stay readable (WCAG AA, 4.5:1) on chip backgrounds in each theme. test/contrast.test.mjs checks them.
export const MOODS = {
  glowing: { label: 'Glowing', color: '#ffb547', day: '#7a4700', night: '#ffc773' },
  chill: { label: 'Chill', color: '#2dd4bf', day: '#0b5f56', night: '#5eead4' },
  hyped: { label: 'Hyped', color: '#ff7a45', day: '#9c3409', night: '#ffa27a' },
  soft: { label: 'Soft', color: '#f472b6', day: '#97245f', night: '#f9a8d4' },
  blue: { label: 'Blue', color: '#60a5fa', day: '#1a52a8', night: '#93c5fd' },
  fired: { label: 'Fired up', color: '#ef4444', day: '#a11616', night: '#fca5a5' },
  curious: { label: 'Curious', color: '#a78bfa', day: '#5b2fc4', night: '#c4b5fd' },
  latenight: { label: 'Late-night', color: '#818cf8', day: '#3c3cb0', night: '#b4bcff' },
};

// Card and chip backgrounds per theme (must match styles.css).
export const THEME_BG = { day: '#ffffff', night: '#1a1327' };
