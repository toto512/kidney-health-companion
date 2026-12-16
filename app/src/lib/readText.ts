// Pure helpers for "Read this page aloud" (no React Native import, so vitest can check them).

// Plain text of a React children tree: strings and numbers, joined; elements contribute their own children (a unit inside a number, for example).
export function textOf(children: unknown): string {
  if (children === null || children === undefined || typeof children === 'boolean') return '';
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  if (Array.isArray(children)) return children.map(textOf).join('');
  if (typeof children === 'object' && 'props' in children) return textOf((children as { props?: { children?: unknown } }).props?.children);
  return '';
}

export type ReadItem = { text: string; x: number; y: number };

// Top to bottom, then left to right (right to left in Hebrew). Items within 8 px of height count as one line.
export function readOrder(items: ReadItem[], rtl: boolean): string[] {
  const lines = [...items].sort((a, b) => a.y - b.y);
  const out: ReadItem[] = [];
  let i = 0;
  while (i < lines.length) {
    const row = [lines[i]];
    let j = i + 1;
    while (j < lines.length && lines[j].y - lines[i].y < 8) { row.push(lines[j]); j++; }
    row.sort((a, b) => (rtl ? b.x - a.x : a.x - b.x));
    out.push(...row);
    i = j;
  }
  return out.map((o) => o.text.replace(/\s+/g, ' ').trim()).filter((t) => /[\p{L}\p{N}]/u.test(t));
}

// Short pieces for the speech engine: Chrome cuts a long utterance off after about 15 seconds, so every piece stays under max characters.
export function speechChunks(parts: string[], max = 180): string[] {
  const pieces: string[] = [];
  for (const p of parts) {
    const sentences = p.match(/[^.!?。]+[.!?。]*/g) ?? [p];
    for (const s0 of sentences) {
      let s = s0.trim();
      while (s.length > max) {
        let cut = s.lastIndexOf(' ', max);
        if (cut < max / 2) cut = max;
        pieces.push(s.slice(0, cut).trim());
        s = s.slice(cut).trim();
      }
      if (s) pieces.push(s);
    }
  }
  // Join tiny neighbours (single words such as "Today") into one piece so the voice does not stutter.
  const out: string[] = [];
  for (const p of pieces) {
    const last = out[out.length - 1];
    if (last !== undefined && last.length + p.length + 2 <= max && (last.length < 40 || p.length < 40)) out[out.length - 1] = `${last.replace(/[.!?。]$/, '')}. ${p}`;
    else out.push(p);
  }
  return out;
}

const norm = (l: string) => { const c = l.toLowerCase().replace('_', '-').split('-')[0]; return c === 'iw' ? 'he' : c; };
// true when some voice speaks the language. An empty list means "not loaded yet" (the web fills it late), so it does not block.
export function hasVoiceFor(voices: { language: string }[], lang: string): boolean {
  if (voices.length === 0) return true;
  return voices.some((v) => norm(v.language) === norm(lang));
}
