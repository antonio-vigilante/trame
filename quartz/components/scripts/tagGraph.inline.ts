import {
  SimulationNodeDatum,
  SimulationLinkDatum,
  forceSimulation,
  forceManyBody,
  forceLink,
  forceCollide,
  forceX,
  forceY,
  select,
  drag,
  zoom,
  zoomIdentity,
} from "d3"
import { registerEscapeHandler } from "./util"
import { monthColor } from "./monthColor"

type TagNode = SimulationNodeDatum & {
  id: string
  label: string
  count: number
  href: string
  month: number
}
type TagLink = SimulationLinkDatum<TagNode> & { weight: number }

const LABEL_MIN = 2 // tag con almeno tanti post: etichetta sempre visibile

type RawGraph = {
  nodes: TagNode[]
  links: { source: string; target: string; weight: number }[]
}

let cleanups: (() => void)[] = []
let modalCleanups: (() => void)[] = []

// Disegna il grafo nello svg indicato e restituisce la funzione che lo smonta
function renderTagGraph(svgEl: SVGSVGElement, raw: RawGraph): () => void {
  const nodes: TagNode[] = raw.nodes.map((n) => ({ ...n }))
  const links: TagLink[] = raw.links.map((l) => ({ ...l }))

  const fullscreen = svgEl.closest(".tag-graph-modal") !== null
  const width = svgEl.clientWidth || 600
  const height = svgEl.clientHeight || 320
  const radius = (n: TagNode) => 2.5 + Math.sqrt(n.count) * 2.2

  // vicini di ogni tag, per l'evidenziazione al passaggio del mouse
  const neighbours = new Map<string, Set<string>>()
  for (const n of nodes) neighbours.set(n.id, new Set([n.id]))
  for (const l of links) {
    neighbours.get(l.source as string)!.add(l.target as string)
    neighbours.get(l.target as string)!.add(l.source as string)
  }

  const svg = select(svgEl)
  svg.selectAll("*").remove()
  svg.attr("viewBox", `${-width / 2} ${-height / 2} ${width} ${height}`)

  const root = svg.append("g")

  const link = root
    .append("g")
    .attr("class", "tg-links")
    .selectAll("line")
    .data(links)
    .join("line")
    .attr("stroke-width", (d) => Math.min(0.6 + d.weight * 0.6, 4))

  const node = root
    .append("g")
    .attr("class", "tg-nodes")
    .selectAll<SVGGElement, TagNode>("g")
    .data(nodes)
    .join("g")
    .attr("class", (d) => (d.count >= LABEL_MIN ? "tg-node labelled" : "tg-node"))

  node
    .append("a")
    .attr("href", (d) => d.href)
    .attr("class", "internal")
    .call((a) => {
      a.append("circle")
        .attr("r", radius)
        .style("fill", (d) => (d.month >= 0 ? monthColor(d.month) : "var(--gray)"))
      a.append("text")
        .attr("dy", (d) => -radius(d) - 3)
        .text((d) => d.label)
    })

  const simulation = forceSimulation<TagNode>(nodes)
    .force(
      "link",
      forceLink<TagNode, TagLink>(links)
        .id((d) => d.id)
        .distance(55)
        .strength((l) => Math.min(0.15 + l.weight * 0.1, 0.8)),
    )
    .force("charge", forceManyBody().strength(-90))
    .force("collide", forceCollide<TagNode>((d) => radius(d) + 2))
    // la forma segue quella del riquadro: larga sul computer, più tonda sul telefono
    .force("x", forceX().strength(Math.min(0.2, 0.07 * (height / width) * 2)))
    .force("y", forceY().strength(0.2))
    .on("tick", () => {
      link
        .attr("x1", (d) => (d.source as TagNode).x!)
        .attr("y1", (d) => (d.source as TagNode).y!)
        .attr("x2", (d) => (d.target as TagNode).x!)
        .attr("y2", (d) => (d.target as TagNode).y!)
      node.attr("transform", (d) => `translate(${d.x},${d.y})`)
    })

  // evidenzia il tag e i suoi vicini
  const highlight = (id: string | null) => {
    svgEl.classList.toggle("focused", id !== null)
    if (id === null) {
      node.classed("active", false)
      link.classed("active", false)
      return
    }
    const near = neighbours.get(id)!
    node.classed("active", (d) => near.has(d.id))
    link.classed(
      "active",
      (d) => (d.source as TagNode).id === id || (d.target as TagNode).id === id,
    )
  }
  node.on("mouseenter", (_, d) => highlight(d.id)).on("mouseleave", () => highlight(null))

  node.call(
    drag<SVGGElement, TagNode>()
      .on("start", (event, d) => {
        if (!event.active) simulation.alphaTarget(0.3).restart()
        d.fx = d.x
        d.fy = d.y
      })
      .on("drag", (event, d) => {
        d.fx = event.x
        d.fy = event.y
      })
      .on("end", (event, d) => {
        if (!event.active) simulation.alphaTarget(0)
        d.fx = null
        d.fy = null
      }),
  )

  const zoomBehavior = zoom<SVGSVGElement, unknown>()
    .scaleExtent([0.3, 4])
    // nel riquadro piccolo la rotella fa scorrere la pagina; per zoomare serve Ctrl (o ⌘)
    .filter((event: any) => {
      if (event.type === "wheel" && !fullscreen) return event.ctrlKey || event.metaKey
      return !event.ctrlKey && !event.button
    })
    .on("zoom", ({ transform }) => root.attr("transform", transform))
  svg.call(zoomBehavior).call(zoomBehavior.transform, zoomIdentity)

  // a disposizione finita, adatta lo zoom perché tutto il grafo entri nel riquadro
  // (se nel frattempo si è già zoomato o trascinato, non tocca niente)
  let touched = false
  svg.on("pointerdown.fit wheel.fit", () => (touched = true))
  simulation.on("end", () => {
    if (touched) return
    const pad = 20
    const xs = nodes.map((n) => n.x!)
    const ys = nodes.map((n) => n.y!)
    const [x0, x1] = [Math.min(...xs) - pad, Math.max(...xs) + pad]
    const [y0, y1] = [Math.min(...ys) - pad, Math.max(...ys) + pad]
    const k = Math.min(1, width / (x1 - x0), height / (y1 - y0))
    if (k >= 1) return
    const t = zoomIdentity.scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2)
    svg.transition().duration(600).call(zoomBehavior.transform, t)
  })

  return () => {
    simulation.stop()
    svg.on(".zoom", null)
    svg.selectAll("*").remove()
  }
}

function closeModals() {
  modalCleanups.forEach((c) => c())
  modalCleanups = []
  for (const modal of document.querySelectorAll(".tag-graph .tag-graph-modal")) {
    modal.classList.remove("active")
  }
}

// Disegna i grafi piccoli della pagina. Si ridisegnano anche su "graphrefresh",
// che il menu del telefono manda quando sposta il grafo o lo rende visibile:
// il grafo prende le misure dal suo contenitore.
function renderSmallGraphs() {
  cleanups.forEach((c) => c())
  cleanups = []
  for (const box of document.querySelectorAll<HTMLElement>(".tag-graph")) {
    const small = box.querySelector<SVGSVGElement>(".tag-graph-svg")
    if (!small || small.clientWidth === 0) continue
    cleanups.push(renderTagGraph(small, JSON.parse(box.dataset.graph!) as RawGraph))
  }
}

document.addEventListener("graphrefresh", renderSmallGraphs)

document.addEventListener("nav", () => {
  closeModals()
  renderSmallGraphs()

  for (const box of document.querySelectorAll<HTMLElement>(".tag-graph")) {
    const raw = JSON.parse(box.dataset.graph!) as RawGraph

    // pulsante per ingrandire: apre il grafo a schermo pieno
    const button = box.querySelector<HTMLButtonElement>(".tag-graph-expand")
    const modal = box.querySelector<HTMLElement>(".tag-graph-modal")
    const big = box.querySelector<SVGSVGElement>(".tag-graph-svg-full")
    if (!button || !modal || !big) continue

    const open = () => {
      closeModals()
      modal.classList.add("active")
      modalCleanups.push(renderTagGraph(big, raw))
    }
    button.addEventListener("click", open)
    window.addCleanup(() => button.removeEventListener("click", open))
    registerEscapeHandler(modal, closeModals)
  }
})
