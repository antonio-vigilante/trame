import { tagLabel } from "../util/tagLabel"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FullSlug, resolveRelative, simplifySlug } from "../util/path"
import { MESI, MESI_LUNGHI, postDay, postTime } from "../util/diary"
// @ts-ignore
import script from "./scripts/timeGraph.inline"
import style from "./styles/tagGraph.scss"
import { EXPAND_ICON } from "./TagGraph"

// Filo del tempo: le note in ordine cronologico, da sinistra a destra,
// legate una alla successiva; i link diretti tra note diventano archi.

export type TimeGraphData = {
  nodes: { id: string; t: number; month: number; label: string; href: string }[]
  links: { source: string; target: string }[]
  months: { t: number; label: string }[]
}

const TimeGraph: QuartzComponent = ({ fileData, allFiles, displayClass }: QuartzComponentProps) => {
  type Post = { slug: FullSlug; day: string; time?: string; tags: string[]; name: string }
  const posts: Post[] = []
  for (const file of allFiles) {
    const day = postDay(file)
    if (!day || !file.slug) continue
    posts.push({
      slug: file.slug,
      day,
      time: postTime(file),
      tags: ((file.frontmatter?.tags ?? []) as string[]).map(tagLabel),
      name: file.filePath ?? file.slug,
    })
  }
  if (posts.length === 0) return null

  // ordine cronologico: giorno, poi ora, poi nome del file
  posts.sort(
    (a, b) =>
      a.day.localeCompare(b.day) ||
      (a.time ?? "").localeCompare(b.time ?? "") ||
      a.name.localeCompare(b.name),
  )

  const toTime = (p: Post) => {
    const [h, m] = (p.time ?? "12.00").split(".").map(Number)
    return Date.parse(`${p.day}T00:00:00Z`) + (h * 60 + m) * 60000
  }

  const ids = new Set(posts.map((p) => simplifySlug(p.slug)))
  const nodes = posts.map((p) => {
    const [y, mo, d] = p.day.split("-").map(Number)
    const date = `${d} ${MESI_LUNGHI[mo - 1]} ${y}${p.time ? `, ${p.time}` : ""}`
    return {
      id: simplifySlug(p.slug),
      t: toTime(p),
      month: mo - 1,
      label: p.tags.length > 0 ? `${date} · ${p.tags.join(", ")}` : date,
      href: resolveRelative(fileData.slug!, p.slug),
    }
  })

  // link diretti tra note (non verso riepiloghi, tag o homepage)
  const links: TimeGraphData["links"] = []
  const seen = new Set<string>()
  for (const file of allFiles) {
    if (!file.slug || !postDay(file)) continue
    const source = simplifySlug(file.slug)
    for (const target of file.links ?? []) {
      if (target === source || !ids.has(target)) continue
      const key = [source, target].sort().join("\u0000")
      if (seen.has(key)) continue
      seen.add(key)
      links.push({ source, target })
    }
  }

  // etichette dei mesi lungo il filo
  const first = new Date(nodes[0].t)
  const last = new Date(nodes[nodes.length - 1].t)
  const months: TimeGraphData["months"] = []
  for (
    let d = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1));
    d <= last;
    d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))
  ) {
    const m = d.getUTCMonth()
    months.push({ t: d.getTime(), label: m === 0 ? `${MESI[m]} ${d.getUTCFullYear()}` : MESI[m] })
  }

  const data: TimeGraphData = { nodes, links, months }

  return (
    <div class={`time-graph ${displayClass ?? ""}`} data-graph={JSON.stringify(data)}>
      <div class="tag-graph-outer">
        <svg class="time-graph-svg" role="img" aria-label="Le note in ordine di tempo" />
        <button class="tag-graph-expand" aria-label="Apri il filo delle note a schermo pieno">
          <svg viewBox="0 0 55 55" fill="currentColor" aria-hidden="true">
            <path d={EXPAND_ICON} />
          </svg>
        </button>
      </div>
      <div class="tag-graph-modal">
        <div class="tag-graph-modal-box">
          <svg class="time-graph-svg time-graph-svg-full" role="img" aria-label="Le note in ordine di tempo" />
        </div>
      </div>
    </div>
  )
}

TimeGraph.css = style
TimeGraph.afterDOMLoaded = script

export default (() => TimeGraph) satisfies QuartzComponentConstructor
