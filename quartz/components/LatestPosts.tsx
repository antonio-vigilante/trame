import { tagLabel } from "../util/tagLabel"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { FilePath, FullSlug, normalizeHastElement, resolveRelative } from "../util/path"
import { htmlToJsx } from "../util/jsx"
import { DiaryPost, MESI_LUNGHI, diaryPosts } from "../util/diary"
import { Element } from "hast"
import style from "./styles/latestPosts.scss"

// Homepage come un blog: gli ultimi post del diario, interi, dal più recente

interface Options {
  limit: number
}

const defaultOptions: Options = { limit: 10 }

const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"]

const dateLabel = (p: DiaryPost) => {
  const [y, m, d] = p.day.split("-").map(Number)
  const weekday = GIORNI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${weekday} ${d} ${MESI_LUNGHI[m - 1]} ${y}`
}

export default ((userOpts?: Partial<Options>) => {
  const opts = { ...defaultOptions, ...userOpts }

  const LatestPosts: QuartzComponent = ({
    fileData,
    allFiles,
    displayClass,
  }: QuartzComponentProps) => {
    const slug = fileData.slug!
    const posts = diaryPosts(allFiles).reverse()
    if (posts.length === 0) return null
    const shown = posts.slice(0, opts.limit)
    const older = posts[opts.limit]
    const href = (p: DiaryPost) => resolveRelative(slug, p.slug as FullSlug)

    return (
      <section class={`latest-posts ${displayClass ?? ""}`} aria-label="Ultimi post">
        {shown.map((p) => {
          const file = allFiles.find((f) => f.slug === p.slug)
          const tags = (file?.frontmatter?.tags ?? []) as string[]
          // il contenuto del post, con i link riportati alla homepage
          const body = file?.htmlAst
            ? htmlToJsx(
                file.filePath as FilePath,
                normalizeHastElement(
                  {
                    type: "element",
                    tagName: "div",
                    properties: { className: ["latest-post-body"] },
                    children: file.htmlAst.children,
                  } as Element,
                  slug,
                  p.slug as FullSlug,
                ),
              )
            : null

          return (
            <article class="latest-post">
              <header class="latest-post-head">
                <a class="latest-post-date internal" href={href(p)}>
                  {dateLabel(p)}
                </a>
                {p.time && <span class="latest-post-time">{p.time}</span>}
              </header>
              {body}
              {tags.length > 0 && (
                <ul class="tags">
                  {tags.map((tag) => (
                    <li>
                      <a
                        href={resolveRelative(slug, `tags/${tag}` as FullSlug)}
                        class="internal tag-link"
                      >
                        {tagLabel(tag)}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          )
        })}
        {older && (
          <nav class="latest-posts-more">
            <a class="internal" href={href(older)}>
              Post precedenti →
            </a>
          </nav>
        )}
      </section>
    )
  }

  LatestPosts.css = style
  return LatestPosts
}) satisfies QuartzComponentConstructor
