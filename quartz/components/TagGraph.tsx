import { tagLabel } from "../util/tagLabel"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FullSlug, resolveRelative, slugTag } from "../util/path"
import { medianMonth, postDay } from "../util/diary"
// @ts-ignore
import script from "./scripts/tagGraph.inline"
import style from "./styles/tagGraph.scss"

// Grafo dei soli tag: un nodo per tag (grande quanto il numero di post),
// un collegamento tra due tag quando compaiono nello stesso post.

export type TagGraphData = {
  nodes: { id: string; label: string; count: number; href: string; month: number }[]
  links: { source: string; target: string; weight: number }[]
}

// stessa icona del pulsante del grafo delle note
export const EXPAND_ICON =
  "M49,0c-3.309,0-6,2.691-6,6c0,1.035,0.263,2.009,0.726,2.86l-9.829,9.829C32.542,17.634,30.846,17,29,17 s-3.542,0.634-4.898,1.688l-7.669-7.669C16.785,10.424,17,9.74,17,9c0-2.206-1.794-4-4-4S9,6.794,9,9s1.794,4,4,4 c0.74,0,1.424-0.215,2.019-0.567l7.669,7.669C21.634,21.458,21,23.154,21,25s0.634,3.542,1.688,4.897L10.024,42.562 C8.958,41.595,7.549,41,6,41c-3.309,0-6,2.691-6,6s2.691,6,6,6s6-2.691,6-6c0-1.035-0.263-2.009-0.726-2.86l12.829-12.829 c1.106,0.86,2.44,1.436,3.898,1.619v10.16c-2.833,0.478-5,2.942-5,5.91c0,3.309,2.691,6,6,6s6-2.691,6-6c0-2.967-2.167-5.431-5-5.91 v-10.16c1.458-0.183,2.792-0.759,3.898-1.619l7.669,7.669C41.215,39.576,41,40.26,41,41c0,2.206,1.794,4,4,4s4-1.794,4-4 s-1.794-4-4-4c-0.74,0-1.424,0.215-2.019,0.567l-7.669-7.669C36.366,28.542,37,26.846,37,25s-0.634-3.542-1.688-4.897l9.665-9.665 C46.042,11.405,47.451,12,49,12c3.309,0,6-2.691,6-6S52.309,0,49,0z M11,9c0-1.103,0.897-2,2-2s2,0.897,2,2s-0.897,2-2,2 S11,10.103,11,9z M6,51c-2.206,0-4-1.794-4-4s1.794-4,4-4s4,1.794,4,4S8.206,51,6,51z M33,49c0,2.206-1.794,4-4,4s-4-1.794-4-4 s1.794-4,4-4S33,46.794,33,49z M29,31c-3.309,0-6-2.691-6-6s2.691-6,6-6s6,2.691,6,6S32.309,31,29,31z M47,41c0,1.103-0.897,2-2,2 s-2-0.897-2-2s0.897-2,2-2S47,39.897,47,41z M49,10c-2.206,0-4-1.794-4-4s1.794-4,4-4s4,1.794,4,4S51.206,10,49,10z"

const TagGraph: QuartzComponent = ({ fileData, allFiles, displayClass }: QuartzComponentProps) => {
  const counts = new Map<string, number>()
  const pairs = new Map<string, number>()

  const days = new Map<string, string[]>()

  for (const file of allFiles) {
    const tags = [...new Set((file.frontmatter?.tags ?? []) as string[])].sort()
    const day = postDay(file)
    for (const t of tags) {
      counts.set(t, (counts.get(t) ?? 0) + 1)
      if (day) days.set(t, [...(days.get(t) ?? []), day])
    }
    for (let i = 0; i < tags.length; i++) {
      for (let j = i + 1; j < tags.length; j++) {
        const key = `${tags[i]}\u0000${tags[j]}`
        pairs.set(key, (pairs.get(key) ?? 0) + 1)
      }
    }
  }
  if (counts.size === 0) return null

  const data: TagGraphData = {
    nodes: [...counts.entries()].map(([tag, count]) => ({
      id: tag,
      label: tagLabel(tag),
      count,
      href: resolveRelative(fileData.slug!, `tags/${slugTag(tag)}` as FullSlug),
      month: medianMonth(days.get(tag)),
    })),
    links: [...pairs.entries()].map(([key, weight]) => {
      const [source, target] = key.split("\u0000")
      return { source, target, weight }
    }),
  }

  return (
    <div class={`tag-graph ${displayClass ?? ""}`} data-graph={JSON.stringify(data)}>
      <div class="tag-graph-outer">
        <svg class="tag-graph-svg" role="img" aria-label="Grafo dei tag" />
        <button class="tag-graph-expand" aria-label="Apri il grafo dei tag a schermo pieno">
          <svg viewBox="0 0 55 55" fill="currentColor" aria-hidden="true">
            <path d={EXPAND_ICON} />
          </svg>
        </button>
      </div>
      <div class="tag-graph-modal">
        <div class="tag-graph-modal-box">
          <svg class="tag-graph-svg tag-graph-svg-full" role="img" aria-label="Grafo dei tag" />
        </div>
      </div>
    </div>
  )
}

TagGraph.css = style
TagGraph.afterDOMLoaded = script

export default (() => TagGraph) satisfies QuartzComponentConstructor
