const NAMES = [
  "Eve", "Otto", "Ivy", "Cleo", "Dara", "Cy",
  "Mia", "Nell", "Rex", "Zia", "Kai", "Lux",
  "Ada", "Bo", "Fin", "Gus", "Hex", "Juno",
];

/** Pick first name not already used; falls back to Name-N. */
export function nextName(used: string[]): string {
  const free = NAMES.find((n) => !used.includes(n));
  if (free) return free;
  let i = 2;
  while (used.includes(`Agent-${i}`)) i++;
  return `Agent-${i}`;
}

export const PANE_COLORS = [
  "#ff8c00", "#4ade80", "#c084fc", "#38bdf8",
  "#f472b6", "#22d3ee", "#facc15", "#a3e635",
];

export function paneColor(name: string): string {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PANE_COLORS[h % PANE_COLORS.length];
}
