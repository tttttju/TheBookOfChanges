/** 中文双引号须成对且不嵌套；同一人连续两段话不应出现“”相接。 */
export function quotesWellFormed(text: string) {
  let depth = 0;
  for (const char of text) {
    if (char === '“') depth += 1;
    else if (char === '”') depth -= 1;
    if (depth < 0 || depth > 1) return false;
  }
  return depth === 0 && !text.includes('”“');
}
