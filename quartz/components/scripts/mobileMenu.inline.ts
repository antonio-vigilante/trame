// Menu del telefono: sposta la mappa del diario, l'elenco dei tag e il grafo dei tag nel menu sotto gli 800px,
// e li riporta nelle sidebar sopra. Il grafo va ridisegnato ogni volta che cambia
// posto o diventa visibile, perché prende la larghezza del contenitore.

const refreshGraph = () =>
  requestAnimationFrame(() => document.dispatchEvent(new CustomEvent("graphrefresh", { detail: {} })))

document.addEventListener("nav", () => {
  const menu = document.querySelector<HTMLElement>(".mobile-menu")
  if (!menu) return
  const button = menu.querySelector<HTMLButtonElement>(".mobile-menu-button")!

  const moved: { el: HTMLElement; slot: HTMLElement; marker: Comment }[] = []
  const entries: [string, HTMLElement | null][] = [
    ["days", document.querySelector<HTMLElement>(".sidebar.left > .diary-heatmap")],
    ["tags", document.querySelector<HTMLElement>(".sidebar.right .tag-index")],
    ["graph", document.querySelector<HTMLElement>(".sidebar.right .tag-graph")],
  ]
  for (const [name, el] of entries) {
    const section = menu.querySelector<HTMLElement>(`[data-section="${name}"]`)!
    if (!el) {
      section.hidden = true
      continue
    }
    const marker = document.createComment(`posto di ${name}`)
    el.before(marker)
    moved.push({ el, slot: section.querySelector<HTMLElement>(".mobile-menu-slot")!, marker })
  }

  const mq = window.matchMedia("(max-width: 800px)")
  const tagDetails = document.querySelector<HTMLDetailsElement>(".tag-index details")
  const place = () => {
    for (const { el, slot, marker } of moved) {
      if (mq.matches) slot.appendChild(el)
      else marker.after(el)
    }
    // nel menu l'elenco dei tag è sempre aperto; su PC torna una tendina chiusa
    if (tagDetails) tagDetails.open = mq.matches
    refreshGraph()
  }
  place()
  mq.addEventListener("change", place)

  const toggleMenu = () => {
    const open = menu.classList.toggle("open")
    button.setAttribute("aria-expanded", String(open))
    button.setAttribute("aria-label", open ? "Chiudi il menu" : "Apri il menu")
  }
  button.addEventListener("click", toggleMenu)

  // "Cerca": chiude il menu e apre la ricerca (il suo pulsante è nascosto su telefono)
  const searchItem = menu.querySelector<HTMLButtonElement>(".mobile-menu-search")
  const searchButton = document.querySelector<HTMLButtonElement>(".search .search-button")
  if (!searchButton) searchItem?.closest<HTMLElement>(".mobile-menu-section")!.setAttribute("hidden", "")
  const openSearch = () => {
    if (menu.classList.contains("open")) toggleMenu()
    searchButton?.click()
  }
  searchItem?.addEventListener("click", openSearch)

  const items = [
    ...menu.querySelectorAll<HTMLButtonElement>(".mobile-menu-item:not(.mobile-menu-search)"),
  ]
  const toggleSection = (e: Event) => {
    const item = e.currentTarget as HTMLButtonElement
    const section = item.closest(".mobile-menu-section")!
    const open = section.classList.toggle("open")
    item.setAttribute("aria-expanded", String(open))
    if (open && section.getAttribute("data-section") === "graph") refreshGraph()
  }
  items.forEach((item) => item.addEventListener("click", toggleSection))

  window.addCleanup(() => {
    mq.removeEventListener("change", place)
    button.removeEventListener("click", toggleMenu)
    searchItem?.removeEventListener("click", openSearch)
    items.forEach((item) => item.removeEventListener("click", toggleSection))
    // rimette tutto a posto prima che la pagina successiva prenda il suo posto
    for (const { el, marker } of moved) {
      marker.after(el)
      marker.remove()
    }
  })
})
