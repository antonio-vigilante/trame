import { tagLabel } from "../util/tagLabel"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FullSlug, resolveRelative, slugTag } from "../util/path"
import style from "./styles/tagCloud.scss"

// Nuvola dei tag per la sidebar: solo i tag usati almeno MIN volte,
// con il numero di post. Come nel calendario del mese, il colore dice
// quanto è usato un tag: grigio per i più rari, poi blu sempre più pieno.
// Nella pagina di un post, i suoi tag sono evidenziati.

const MIN = 2

// livello 0: grigio; 1–3: blu sempre più intenso
const level = (n: number) => (n >= 12 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0)

const TagCloud: QuartzComponent = ({ fileData, allFiles, displayClass }: QuartzComponentProps) => {
  const counts = new Map<string, number>()
  for (const file of allFiles) {
    for (const tag of new Set((file.frontmatter?.tags ?? []) as string[])) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1)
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
          return (
            <li>
              <a
                class={`internal tag-cloud-item${current.has(tag) ? " current" : ""}`}
                href={resolveRelative(fileData.slug!, `tags/${slugTag(tag)}` as FullSlug)}
                data-level={level(n)}
                title={`${n} post`}
              >
                {tagLabel(tag)}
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
