import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FullSlug, resolveRelative } from "../util/path"
import { DiaryPost, MESI_LUNGHI, diaryPosts } from "../util/diary"
import style from "./styles/postNav.scss"

// Navigatore in fondo al singolo post: il post precedente e quello successivo nel diario

const label = (p: DiaryPost) => {
  const [y, m, d] = p.day.split("-").map(Number)
  return `${d} ${MESI_LUNGHI[m - 1]} ${y}${p.time ? ` · ${p.time}` : ""}`
}

const PostNav: QuartzComponent = ({ fileData, allFiles, displayClass }: QuartzComponentProps) => {
  const posts = diaryPosts(allFiles)
  const i = posts.findIndex((p) => p.slug === fileData.slug)
  if (i === -1) return null
  const prev = posts[i - 1]
  const next = posts[i + 1]
  const href = (p: DiaryPost) => resolveRelative(fileData.slug!, p.slug as FullSlug)

  return (
    <nav class={`post-nav ${displayClass ?? ""}`} aria-label="Post precedente e successivo">
      {prev ? (
        <a class="post-nav-link prev internal" href={href(prev)} rel="prev">
          <span class="post-nav-dir">← precedente</span>
          <span class="post-nav-date">{label(prev)}</span>
        </a>
      ) : (
        <span />
      )}
      {next ? (
        <a class="post-nav-link next internal" href={href(next)} rel="next">
          <span class="post-nav-dir">successivo →</span>
          <span class="post-nav-date">{label(next)}</span>
        </a>
      ) : (
        <span />
      )}
    </nav>
  )
}

PostNav.css = style

export default (() => PostNav) satisfies QuartzComponentConstructor
