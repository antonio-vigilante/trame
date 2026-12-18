import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FullSlug, resolveRelative } from "../util/path"
import { MESI, MESI_LUNGHI, postDay } from "../util/diary"
import style from "./styles/heatmap.scss"

// Mappa del diario: per ogni anno due griglie (gennaio–giugno, luglio–dicembre),
// una colonna per settimana, una riga per giorno (lunedì in alto). Il colore dice quanti post ci sono.

type Post = { slug: FullSlug; title: string }

const dayKey = (d: Date) => d.toISOString().slice(0, 10)

const Heatmap: QuartzComponent = ({ fileData, allFiles, displayClass }: QuartzComponentProps) => {
  const byDay = new Map<string, Post[]>()
  for (const file of allFiles) {
    const day = postDay(file)
    if (!day || !file.slug) continue
    const list = byDay.get(day) ?? []
    list.push({ slug: file.slug, title: file.frontmatter?.title ?? file.slug })
    byDay.set(day, list)
  }
  if (byDay.size === 0) return null

  const days = [...byDay.keys()].sort()
  const first = new Date(days[0] + "T00:00:00Z")
  const firstYear = first.getUTCFullYear()
  const lastYear = new Date(days[days.length - 1] + "T00:00:00Z").getUTCFullYear()

  // Solo gli anni che hanno almeno un post, dal più recente
  const years: number[] = []
  for (let y = lastYear; y >= firstYear; y--) {
    if (days.some((d) => d.startsWith(`${y}-`))) years.push(y)
  }

  return (
    <div class={`diary-heatmap ${displayClass ?? ""}`}>
      {years.map((year) => {
        // Il primo anno parte dal mese del primo post, gli altri da gennaio.
        // Ogni anno è diviso in due semestri, così la griglia sta nella
        // larghezza della sidebar senza scorrere.
        const firstMonth = year === firstYear ? first.getUTCMonth() : 0
        let count = 0
        const halves = [
          [0, 5],
          [6, 11],
        ]
          .filter(([, to]) => to >= firstMonth)
          .map(([from, to]) => {
            const start = new Date(Date.UTC(year, Math.max(from, firstMonth), 1))
            const end = new Date(Date.UTC(year, to + 1, 0))

            // Allinea l'inizio al lunedì
            const gridStart = new Date(start)
            gridStart.setUTCDate(gridStart.getUTCDate() - ((gridStart.getUTCDay() + 6) % 7))

            const weeks: { date: Date; inRange: boolean }[][] = []
            const monthLabels: { col: number; label: string }[] = []
            for (let d = new Date(gridStart), col = 0; d <= end; col++) {
              const week: { date: Date; inRange: boolean }[] = []
              for (let i = 0; i < 7; i++) {
                const inRange = d >= start && d <= end
                if (inRange && d.getUTCDate() === 1) {
                  monthLabels.push({ col, label: MESI[d.getUTCMonth()] })
                }
                if (inRange) count += byDay.get(dayKey(d))?.length ?? 0
                week.push({ date: new Date(d), inRange })
                d.setUTCDate(d.getUTCDate() + 1)
              }
              weeks.push(week)
            }
            return { weeks, monthLabels }
          })

        return (
          <div class="heatmap-year">
            <div class="heatmap-head">
              <span class="heatmap-year-label">{year}</span>
              <span class="heatmap-count">{count} post</span>
            </div>
            {halves.map(({ weeks, monthLabels }) => (
              <div class="heatmap-grid">
                <div class="heatmap-months">
                  {monthLabels.map(({ col, label }) => (
                    <span style={`grid-column: ${col + 1}`}>{label}</span>
                  ))}
                </div>
                <div class="heatmap-cells">
                  {weeks.map((week) =>
                    week.map(({ date, inRange }) => {
                      if (!inRange) return <span class="heatmap-cell empty" />
                      const posts = byDay.get(dayKey(date)) ?? []
                      const level = Math.min(posts.length, 3)
                      const label = `${date.getUTCDate()} ${MESI_LUNGHI[date.getUTCMonth()]} ${year}`
                      if (posts.length === 0) {
                        return <span class="heatmap-cell" data-level="0" title={label} />
                      }
                      const tip = posts.length === 1 ? label : `${label} · ${posts.length} post`
                      return (
                        <a
                          class="heatmap-cell internal"
                          data-level={level}
                          href={resolveRelative(fileData.slug!, posts[0].slug)}
                          title={tip}
                          aria-label={tip}
                        />
                      )
                    }),
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      })}
      <div class="heatmap-legend" aria-hidden="true">
        <span>meno</span>
        <span class="heatmap-cell" data-level="0" />
        <span class="heatmap-cell" data-level="1" />
        <span class="heatmap-cell" data-level="2" />
        <span class="heatmap-cell" data-level="3" />
        <span>più</span>
      </div>
    </div>
  )
}

Heatmap.css = style

export default (() => Heatmap) satisfies QuartzComponentConstructor
