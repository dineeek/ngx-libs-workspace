/** Commas and the kinds of spaces change with every version of the language data. */
export function plain(text: string | null): string | null {
  return (
    text &&
    text
      .replace(/,/g, '')
      .replace(/\s*–\s*/g, '–')
      .replace(/\s+/g, ' ')
  )
}
