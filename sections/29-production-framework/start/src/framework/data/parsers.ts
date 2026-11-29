// Two file formats for test data: a JSON array, or one value per line.
export function jsonRecords(text: string): unknown[] {
  const value: unknown = JSON.parse(text);
  if (!Array.isArray(value)) throw new Error('Expected a JSON array');
  return value;
}
export function textLines(text: string): string[] {
  return text.split(/\r?\n/).map((x) => x.trim()).filter((x) => x.length > 0 && !x.startsWith('#'));
}
