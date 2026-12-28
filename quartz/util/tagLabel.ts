// Nome di un tag come si legge sul sito. Quartz mette i trattini al posto degli
// spazi (servono per l'indirizzo della pagina): qui tornano spazi.

// tag in cui un trattino fa parte del nome
const ECCEZIONI: Record<string, string> = {
  "Byung-Chul-Han": "Byung-Chul Han",
}

export const tagLabel = (tag: string): string => ECCEZIONI[tag] ?? tag.replace(/-/g, " ")
