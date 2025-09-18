// Hard-safe chunker: guarantees chunks <= maxLen, even if a "sentence" is huge.
export function chunkText(text: string, maxLen = 1200): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  const parts: string[] = [];
  let buf = '';

  const sentences = clean.split(/(?<=[.!?])\s+/);

  for (const sentence of sentences) {
    if (sentence.length > maxLen) {
      if (buf) {
        parts.push(buf.trim());
        buf = '';
      }
      for (let i = 0; i < sentence.length; i += maxLen) {
        parts.push(sentence.slice(i, i + maxLen).trim());
      }
      continue;
    }

    if ((buf ? buf.length + 1 : 0) + sentence.length > maxLen) {
      if (buf) parts.push(buf.trim());
      buf = sentence;
    } else {
      buf += (buf ? ' ' : '') + sentence;
    }
  }

  if (buf) parts.push(buf.trim());
  return parts;
}
