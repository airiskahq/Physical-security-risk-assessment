/** Quotes text for use as a CSS string, for example in a print footer's content: property.
 * Escapes backslashes and quotes, turns line breaks into spaces and drops other control characters,
 * so the text can never end the string early. */
export function cssString(s: string): string {
  const body = s
    .replace(/[\r\n\f\u2028\u2029]+/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"');
  return `"${body}"`;
}
