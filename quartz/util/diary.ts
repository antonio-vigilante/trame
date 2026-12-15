import { QuartzPluginData } from "../plugins/vfile"

// Funzioni comuni per i post del diario (usate dalla mappa e dal filo del tempo)

export const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"]
export const MESI_LUNGHI = [
  "gennaio",
  "febbraio",
  "marzo",
  "aprile",
  "maggio",
  "giugno",
  "luglio",
  "agosto",
  "settembre",
  "ottobre",
  "novembre",
  "dicembre",
]

function fileName(file: QuartzPluginData): string {
  return (file.filePath ?? "").split(/[\\/]/).pop()?.replace(/\.md$/, "") ?? ""
}

// Giorno del post (YYYY-MM-DD): prima la data in frontmatter (se è un giorno completo),
// altrimenti quella nel nome del file. I riepiloghi mensili (YYYY-MM) restano fuori.
export function postDay(file: QuartzPluginData): string | undefined {
  const name = fileName(file)
  if (!/^\d{4}/.test(name) || /^\d{4}-\d{2}$/.test(name)) return undefined

  const fm = file.frontmatter?.date as unknown
  const fmStr = fm instanceof Date ? fm.toISOString() : String(fm ?? "").replace(/["']/g, "")
  const fromFm = fmStr.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (fromFm) return `${fromFm[1]}-${fromFm[2]}-${fromFm[3]}`

  const fromName = name.match(/^(\d{4})-?(\d{2})-?(\d{2})/)
  if (fromName) return `${fromName[1]}-${fromName[2]}-${fromName[3]}`
  return undefined
}

// Ora del post (HH.MM), se è nel nome del file: 2026-12-03_1408, 2026-02-13 17.06, 2025-12-09-0802
export function postTime(file: QuartzPluginData): string | undefined {
  const m = fileName(file).match(/^\d{4}-?\d{2}-?\d{2}[ _-]+(\d{2})[.:]?(\d{2})/)
  return m ? `${m[1]}.${m[2]}` : undefined
}

// Mese (0-11) della data mediana di un elenco di giorni YYYY-MM-DD; -1 se vuoto
export function medianMonth(days: string[] | undefined): number {
  if (!days || days.length === 0) return -1
  const sorted = [...days].sort()
  return Number(sorted[Math.floor((sorted.length - 1) / 2)].slice(5, 7)) - 1
}
