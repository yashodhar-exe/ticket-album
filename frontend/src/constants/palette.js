export const POSTER_COLORS = [
  { hex: '#260fc1', name: 'cobalt' },
  { hex: '#aa0001', name: 'crimson' },
  { hex: '#0d3b2e', name: 'pine' },
  { hex: '#4a0e78', name: 'violet' },
  { hex: '#0a1e5e', name: 'midnight' },
  { hex: '#7c1d05', name: 'rust' },
  { hex: '#141414', name: 'ink' },
];

const LAST_COLOR_KEY = 'ticket-album:last-bg';

export function pickInitialColor() {
  try {
    const previous = sessionStorage.getItem(LAST_COLOR_KEY);
    const candidates = previous
      ? POSTER_COLORS.filter((c) => c.hex !== previous)
      : POSTER_COLORS;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    sessionStorage.setItem(LAST_COLOR_KEY, chosen.hex);
    return chosen;
  } catch {
    return POSTER_COLORS[Math.floor(Math.random() * POSTER_COLORS.length)];
  }
}

export function pickNextColor(currentHex) {
  const candidates = POSTER_COLORS.filter((c) => c.hex !== currentHex);
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  try {
    sessionStorage.setItem(LAST_COLOR_KEY, chosen.hex);
  } catch {
    // Ignore storage errors in restricted environments
  }
  return chosen;
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatMonthYear(month, year) {
  const monthLabel = MONTH_NAMES[month - 1] || 'Unknown';
  return `${monthLabel} ${year}`;
}
