export function dictionaries(rows: Record<string, readonly [string, string, string]>) {
  const column = (index: number): Record<string, string> =>
    Object.fromEntries(Object.entries(rows).map(([key, values]) => [key, values[index]]));
  return {en: column(0), ru: column(1), kk: column(2)};
}
