// quartz.layout.ts
import { PageLayout, SharedLayout } from "./quartz/cfg"
import * as Component from "./quartz/components"

// components shared across all pages
export const sharedPageComponents: SharedLayout = {
  head: Component.Head(),
  header: [],
  // navigatore precedente/successivo: compare solo nei post del diario
  afterBody: [Component.PostNav()],
  footer: Component.Footer({
    links: {},
  }),
}

// sidebar uguali in tutte le pagine
// sinistra: titolo e mappa del diario, anno per anno (su telefono: titolo e menu)
const leftSidebar = [
  Component.PageTitle(),
  Component.DesktopOnly(Component.Heatmap()),
  // su telefono: menu con Cerca, Tag e Grafo
  Component.MobileMenu(),
]

// destra: cerca, grafo dei tag e tendina con tutti i tag
const rightSidebar = [
  Component.Search(),
  Component.TagGraph(),
  Component.TagIndex(),
]

// components for pages that display a single page (e.g. a single note)
export const defaultContentPageLayout: PageLayout = {
  beforeBody: [
    Component.ConditionalRender({
      component: Component.Breadcrumbs({ showCurrentPage: false }),
      condition: (page) => page.fileData.slug !== "index",
    }),
    Component.ConditionalRender({
      component: Component.ArticleTitle(),
      condition: (page) => page.fileData.slug !== "index",
    }),
    Component.ConditionalRender({
      component: Component.ContentMeta(),
      condition: (page) => page.fileData.slug !== "index",
    }),
    Component.TagList(),
    // homepage: la presentazione, prima dei post
    Component.ConditionalRender({
      component: Component.Tagline(),
      condition: (page) => page.fileData.slug === "index",
    }),
    // homepage come un blog: gli ultimi post
    Component.ConditionalRender({
      component: Component.LatestPosts({ limit: 10 }),
      condition: (page) => page.fileData.slug === "index",
    }),
  ],
  left: leftSidebar,
  right: rightSidebar,
}

// components for pages that display lists of pages  (e.g. tags or folders)
export const defaultListPageLayout: PageLayout = {
  beforeBody: [Component.Breadcrumbs({ showCurrentPage: false }), Component.ArticleTitle(), Component.ContentMeta()],
  left: leftSidebar,
  right: rightSidebar,
}
