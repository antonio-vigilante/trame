import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"

// Presentazione del diario, in un callout pastello in homepage, prima dei post
const Tagline: QuartzComponent = ({ displayClass }: QuartzComponentProps) => {
  return (
    <div class={`home-intro ${displayClass ?? ""}`}>
      <p>
        <em>Trame</em> è un piccolo diario per testo, suoni e immagini del processo temporaneo
        Antonio Vigilante.
      </p>
    </div>
  )
}

export default (() => Tagline) satisfies QuartzComponentConstructor
