import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FullSlug, resolveRelative, slugTag } from "../util/path"
import { medianMonth, postDay } from "../util/diary"
import { monthColor } from "./scripts/monthColor"
import style from "./styles/tagCloud.scss"

// Nuvola dei tag per la sidebar: solo i tag usati almeno MIN volte,
// ognuno su uno sfondo tenue del colore del suo mese, con il numero di post.
// Nella pagina di un post, i suoi tag sono evidenziati.

const MIN = 2

const TagCloud: QuartzComponent = ({ fileData, allFiles, displayClass }: QuartzComponentProps) => {
  const counts = new Map<string, number>()
  const days = new Map<string, string[]>()
  for (const file of allFiles) {
    const day = postDay(file)
    for (const tag of new Set((file.frontmatter?.tags ?? []) as string[])) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1)
      if (day) days.set(tag, [...(days.get(tag) ?? []), day])
    }
  }

  const tags = [...counts.entries()]
    .filter(([, n]) => n >= MIN)
    .sort(([a], [b]) => a.localeCompare(b, "it", { sensitivity: "base" }))
  if (tags.length === 0) return null

  const current = new Set((fileData.frontmatter?.tags ?? []) as string[])

  return (
    <div class={`tag-cloud ${displayClass ?? ""}`}>
      <h3>Tag</h3>
      <ul>
        {tags.map(([tag, n]) => {
          const month = medianMonth(days.get(tag))
          const color = month >= 0 ? monthColor(month) : "var(--gray)"
          const tint = month >= 0 ? monthColor(month, 0.16) : "var(--lightgray)"
          return (
            <li>
              <a
                class={`internal tag-cloud-item${current.has(tag) ? " current" : ""}`}
                href={resolveRelative(fileData.slug!, `tags/${slugTag(tag)}` as FullSlug)}
                style={`--tag-color: ${color}; --tag-tint: ${tint}`}
                title={`${n} post`}
              >
                {tag.replace(/-/g, " ")}
                <span class="tag-cloud-count">{n}</span>
              </a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

TagCloud.css = style

export default (() => TagCloud) satisfies QuartzComponentConstructor
