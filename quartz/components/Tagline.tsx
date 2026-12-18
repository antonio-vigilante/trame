import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"

// Presentazione del diario, in un riquadro grigio chiarissimo nella sidebar destra
const Tagline: QuartzComponent = ({ displayClass }: QuartzComponentProps) => {
  return (
    <div class={`sidebar-intro ${displayClass ?? ""}`}>
      <p class="sidebar-tagline">
        <em>Trame</em> è un piccolo diario per testo, suoni e immagini del processo temporaneo
        Antonio Vigilante.
      </p>
    </div>
  )
}

export default (() => Tagline) satisfies QuartzComponentConstructor
