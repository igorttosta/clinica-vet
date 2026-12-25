// As fontes padrão do PDF só desenham o alfabeto latino. Texto digitado pela equipe pode
// ter símbolos fora disso (emoji, "≥", "→"): são trocados aqui para não saírem borrados no
// documento nem derrubarem a geração.
const SUBSTITUTES: Record<string, string> = {
  "−": "-",
  "≥": ">=",
  "≤": "<=",
  "→": "->",
  "←": "<-",
  "\t": " ",
  "\r": "",
};
const SUPPORTED = /^[\n\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]$/;
const EMOJI = /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]$/u;

export function pdfText(value: string): string {
  return Array.from(value.normalize("NFC"), (char) => {
    if (char in SUBSTITUTES) return SUBSTITUTES[char];
    if (SUPPORTED.test(char)) return char;
    return EMOJI.test(char) ? "" : "?";
  }).join("");
}

// Aplica o mesmo tratamento a todos os textos de um objeto.
export function pdfTextDeep<T>(value: T): T {
  if (typeof value === "string") return pdfText(value) as T;
  if (Array.isArray(value)) return value.map((item) => pdfTextDeep(item)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, pdfTextDeep(item)])
    ) as T;
  }
  return value;
}
