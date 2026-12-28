import { tagLabel } from "../util/tagLabel"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FullSlug, resolveRelative, slugTag } from "../util/path"
import style from "./styles/tagIndex.scss"

// Tutti i tag in ordine alfabetico, con il numero di post.
// Su PC è un menu a tendina nella sidebar destra; su telefono lo script del
// menu lo sposta nella voce "Tag" e lo apre.

const TagIndex: QuartzComponent = ({ fileData, allFiles, displayClass }: QuartzComponentProps) => {
  const counts = new Map<string, number>()
  for (const file of allFiles) {
    for (const tag of new Set((file.frontmatter?.tags ?? []) as string[])) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
  }
  if (counts.size === 0) return null

  const tags = [...counts.entries()].sort(([a], [b]) =>
    a.localeCompare(b, "it", { sensitivity: "base" }),
  )
  const current = new Set((fileData.frontmatter?.tags ?? []) as string[])

  return (
    <div class={`tag-index ${displayClass ?? ""}`}>
      <details>
        <summary>
          Tutti i tag <span class="tag-index-total">{tags.length}</span>
        </summary>
        <ul>
          {tags.map(([tag, n]) => (
            <li>
              <a
                class={`internal tag-index-item${current.has(tag) ? " current" : ""}`}
                href={resolveRelative(fileData.slug!, `tags/${slugTag(tag)}` as FullSlug)}
              >
                <span>{tagLabel(tag)}</span>
                <span class="tag-index-count">{n}</span>
              </a>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}

TagIndex.css = style

export default (() => TagIndex) satisfies QuartzComponentConstructor
