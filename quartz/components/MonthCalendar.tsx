import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FullSlug, resolveRelative } from "../util/path"
import { DiaryPost, MESI_LUNGHI, diaryPosts, pageMonth, postDay } from "../util/diary"
import style from "./styles/monthCalendar.scss"

// Calendario del mese del post, nella sidebar: i giorni con post sono link,
// il giorno del post aperto è evidenziato. Le frecce portano al mese con post
// più vicino, prima o dopo.

const GIORNI = ["lu", "ma", "me", "gi", "ve", "sa", "do"]

const MonthCalendar: QuartzComponent = ({
  fileData,
  allFiles,
  displayClass,
}: QuartzComponentProps) => {
  const month = pageMonth(fileData)
  if (!month) return null
  const today = postDay(fileData)

  const posts = diaryPosts(allFiles)
  const byDay = new Map<string, DiaryPost[]>()
  for (const p of posts) {
    if (!p.day.startsWith(month)) continue
    const list = byDay.get(p.day) ?? []
    list.push(p)
    byDay.set(p.day, list)
  }

  const href = (slug: string) => resolveRelative(fileData.slug!, slug as FullSlug)
  // ultimo post del mese precedente con post, primo del successivo
  const prev = [...posts].reverse().find((p) => p.day.slice(0, 7) < month)
  const next = posts.find((p) => p.day.slice(0, 7) > month)

  const [year, m] = month.split("-").map(Number)
  const daysInMonth = new Date(Date.UTC(year, m, 0)).getUTCDate()
  const offset = (new Date(Date.UTC(year, m - 1, 1)).getUTCDay() + 6) % 7
  const monthName = `${MESI_LUNGHI[m - 1]} ${year}`
  const count = [...byDay.values()].reduce((n, l) => n + l.length, 0)

  const cells = []
  for (let i = 0; i < offset; i++) cells.push(<span class="cal-day empty" />)
  for (let d = 1; d <= daysInMonth; d++) {
    const day = `${month}-${String(d).padStart(2, "0")}`
    const list = byDay.get(day)
    const current = day === today
    if (!list) {
      cells.push(<span class="cal-day">{d}</span>)
      continue
    }
    const tip = `${d} ${monthName}${list.length > 1 ? ` · ${list.length} post` : ""}`
    // nel giorno aperto, se ci sono più post, il link porta a quello successivo della giornata
    const idx = current ? list.findIndex((p) => p.slug === fileData.slug) : -1
    const target = current && list.length > 1 ? list[(idx + 1) % list.length] : list[0]
    cells.push(
      <a
        class={`cal-day has-post internal${current ? " current" : ""}`}
        href={href(target.slug)}
        title={tip}
        aria-label={tip}
        aria-current={current ? "page" : undefined}
        data-count={Math.min(list.length, 3)}
      >
        {d}
      </a>,
    )
  }

  return (
    <div class={`month-calendar ${displayClass ?? ""}`}>
      <div class="cal-head">
        {prev ? (
          <a class="cal-arrow internal" href={href(prev.slug)} title="Mese precedente" aria-label="Mese precedente">
            ‹
          </a>
        ) : (
          <span class="cal-arrow disabled">‹</span>
        )}
        <h3>
          {monthName}
          <span class="cal-count">{count} post</span>
        </h3>
        {next ? (
          <a class="cal-arrow internal" href={href(next.slug)} title="Mese successivo" aria-label="Mese successivo">
            ›
          </a>
        ) : (
          <span class="cal-arrow disabled">›</span>
        )}
      </div>
      <div class="cal-grid">
        {GIORNI.map((g) => (
          <span class="cal-weekday">{g}</span>
        ))}
        {cells}
      </div>
    </div>
  )
}

MonthCalendar.css = style

export default (() => MonthCalendar) satisfies QuartzComponentConstructor
