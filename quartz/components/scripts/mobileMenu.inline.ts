// Menu del telefono: sposta la nuvola dei tag e il grafo nel menu sotto gli 800px,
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
    ["tags", document.querySelector<HTMLElement>(".sidebar.left .tag-cloud")],
    ["graph", document.querySelector<HTMLElement>(".sidebar.right .graph")],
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
  // niente da mostrare (es. pagina senza tag né grafo): niente menu
  if (moved.length === 0) {
    menu.hidden = true
    return
  }

  const mq = window.matchMedia("(max-width: 800px)")
  const place = () => {
    for (const { el, slot, marker } of moved) {
      if (mq.matches) slot.appendChild(el)
      else marker.after(el)
    }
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

  const items = [...menu.querySelectorAll<HTMLButtonElement>(".mobile-menu-item")]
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
    items.forEach((item) => item.removeEventListener("click", toggleSection))
    // rimette tutto a posto prima che la pagina successiva prenda il suo posto
    for (const { el, marker } of moved) {
      marker.after(el)
      marker.remove()
    }
  })
})
