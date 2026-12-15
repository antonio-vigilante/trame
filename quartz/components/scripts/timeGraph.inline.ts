import {
  SimulationNodeDatum,
  SimulationLinkDatum,
  forceSimulation,
  forceCollide,
  forceY,
  scaleTime,
  select,
  zoom,
  zoomIdentity,
} from "d3"
import { registerEscapeHandler } from "./util"
import { monthColor } from "./monthColor"

type NoteNode = SimulationNodeDatum & {
  id: string
  t: number
  month: number
  label: string
  href: string
}
type NoteLink = SimulationLinkDatum<NoteNode>

type RawGraph = {
  nodes: NoteNode[]
  links: { source: string; target: string }[]
  months: { t: number; label: string }[]
}

let cleanups: (() => void)[] = []
let modalCleanups: (() => void)[] = []


function renderTimeGraph(svgEl: SVGSVGElement, raw: RawGraph): () => void {
  const nodes: NoteNode[] = raw.nodes.map((n) => ({ ...n }))
  const fullscreen = svgEl.closest(".tag-graph-modal") !== null
  const width = svgEl.clientWidth || 600
  const height = svgEl.clientHeight || 320
  const margin = 24

  // asse del tempo: dalla prima all'ultima nota, da sinistra a destra
  const x = scaleTime()
    .domain([nodes[0].t, nodes[nodes.length - 1].t])
    .range([-width / 2 + margin, width / 2 - margin])
  for (const n of nodes) {
    n.fx = x(n.t) // la data fissa la posizione orizzontale
    n.x = n.fx
    n.y = 0
  }

  const byId = new Map(nodes.map((n) => [n.id, n]))
  const direct: NoteLink[] = raw.links
    .filter((l) => byId.has(l.source) && byId.has(l.target))
    .map((l) => ({ source: byId.get(l.source)!, target: byId.get(l.target)! }))

  const svg = select(svgEl)
  svg.selectAll("*").remove()
  svg.attr("viewBox", `${-width / 2} ${-height / 2} ${width} ${height}`)
  const root = svg.append("g")

  // mesi in alto (il primo parte dalla prima nota, non dal giorno 1)
  const monthX = (t: number) => x(Math.max(t, nodes[0].t))
  const months = root.append("g").attr("class", "tm-months")
  months
    .selectAll("line")
    .data(raw.months)
    .join("line")
    .attr("x1", (d) => monthX(d.t))
    .attr("x2", (d) => monthX(d.t))
    .attr("y1", -height / 2 + 20)
    .attr("y2", height / 2 - 8)
  // etichette: salta quelle che si sovrapporrebbero alla precedente (schermi stretti)
  let lastEnd = -Infinity
  const shownMonths = raw.months.filter((d) => {
    const start = monthX(d.t) + 3
    if (start < lastEnd + 4) return false
    lastEnd = start + d.label.length * 5.2
    return true
  })
  months
    .selectAll("text")
    .data(shownMonths)
    .join("text")
    .attr("x", (d) => monthX(d.t) + 3)
    .attr("y", -height / 2 + 14)
    .text((d) => d.label)

  const threadPath = root.append("path").attr("class", "tm-thread")
  const arcs = root.append("g").attr("class", "tm-arcs").selectAll("path").data(direct).join("path")

  const node = root
    .append("g")
    .attr("class", "tm-nodes")
    .selectAll<SVGAElement, NoteNode>("a")
    .data(nodes)
    .join("a")
    .attr("href", (d) => d.href)
    .attr("class", "internal tm-node")

  node
    .append("circle")
    .attr("r", 3.5)
    .attr("fill", (d) => monthColor(d.month))
  node.append("title").text((d) => d.label)

  const label = root.append("text").attr("class", "tm-label")

  const draw = () => {
    threadPath.attr(
      "d",
      "M" + nodes.map((n) => `${n.x!.toFixed(1)},${n.y!.toFixed(1)}`).join("L"),
    )
    // link diretti: archi sopra il filo
    arcs.attr("d", (d) => {
      const s = d.source as NoteNode
      const t = d.target as NoteNode
      const mx = (s.x! + t.x!) / 2
      const lift = Math.min(Math.abs(t.x! - s.x!) / 2, height / 2 - 20)
      return `M${s.x},${s.y}Q${mx},${Math.min(s.y!, t.y!) - lift} ${t.x},${t.y}`
    })
    node.attr("transform", (d) => `translate(${d.x},${d.y})`)
  }

  // in verticale le note si scostano quanto basta per non sovrapporsi:
  // dove si scrive di più il filo si gonfia
  const simulation = forceSimulation<NoteNode>(nodes)
    .force("y", forceY<NoteNode>(0).strength(0.08))
    .force("collide", forceCollide<NoteNode>(4.5))
    .on("tick", draw)

  // passando sopra una nota: data e tag
  node
    .on("mouseenter", (_, d) => {
      svgEl.classList.add("focused")
      node.classed("active", (n) => n === d)
      const right = d.x! > width / 4
      label
        .attr("x", d.x! + (right ? -8 : 8))
        .attr("y", d.y! - 8)
        .attr("text-anchor", right ? "end" : "start")
        .text(d.label)
    })
    .on("mouseleave", () => {
      svgEl.classList.remove("focused")
      node.classed("active", false)
      label.text("")
    })

  const zoomBehavior = zoom<SVGSVGElement, unknown>()
    .scaleExtent([0.5, 8])
    // nel riquadro piccolo la rotella fa scorrere la pagina; per zoomare serve Ctrl (o ⌘)
    .filter((event: any) => {
      if (event.type === "wheel" && !fullscreen) return event.ctrlKey || event.metaKey
      return !event.ctrlKey && !event.button
    })
    .on("zoom", ({ transform }) => root.attr("transform", transform))
  svg.call(zoomBehavior).call(zoomBehavior.transform, zoomIdentity)

  return () => {
    simulation.stop()
    svg.on(".zoom", null)
    svg.selectAll("*").remove()
  }
}

function closeModals() {
  modalCleanups.forEach((c) => c())
  modalCleanups = []
  for (const modal of document.querySelectorAll(".time-graph .tag-graph-modal")) {
    modal.classList.remove("active")
  }
}

document.addEventListener("nav", () => {
  cleanups.forEach((c) => c())
  cleanups = []
  closeModals()

  for (const box of document.querySelectorAll<HTMLElement>(".time-graph")) {
    const raw = JSON.parse(box.dataset.graph!) as RawGraph
    if (raw.nodes.length === 0) continue
    const small = box.querySelector<SVGSVGElement>(".tag-graph-outer .time-graph-svg")
    if (small) cleanups.push(renderTimeGraph(small, raw))

    const button = box.querySelector<HTMLButtonElement>(".tag-graph-expand")
    const modal = box.querySelector<HTMLElement>(".tag-graph-modal")
    const big = box.querySelector<SVGSVGElement>(".time-graph-svg-full")
    if (!button || !modal || !big) continue

    const open = () => {
      closeModals()
      modal.classList.add("active")
      modalCleanups.push(renderTimeGraph(big, raw))
    }
    button.addEventListener("click", open)
    window.addCleanup(() => button.removeEventListener("click", open))
    registerEscapeHandler(modal, closeModals)
  }
})
