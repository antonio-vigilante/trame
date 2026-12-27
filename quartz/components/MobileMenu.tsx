import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
// @ts-ignore
import script from "./scripts/mobileMenu.inline"
import style from "./styles/mobileMenu.scss"

// Menu a scomparsa per il telefono. "Cerca" apre la ricerca; "Giorni", "Tag" e
// "Grafo" si aprono a fisarmonica. Lo script ci sposta dentro la mappa del diario
// (sidebar sinistra), l'elenco di tutti i tag e il grafo dei tag (sidebar destra) quando lo schermo è stretto, e li rimette a
// posto quando si allarga.

const chevron = (
  <svg class="mobile-menu-chevron" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <polyline points="6 9 12 15 18 9" fill="none" stroke="currentColor" stroke-width="2" />
  </svg>
)

const MobileMenu: QuartzComponent = ({ displayClass }: QuartzComponentProps) => (
  <div class={`mobile-menu ${displayClass ?? ""}`}>
    <button
      class="mobile-menu-button"
      type="button"
      aria-label="Apri il menu"
      aria-expanded="false"
      aria-controls="mobile-menu-panel"
    >
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <line class="bar top" x1="4" y1="7" x2="20" y2="7" />
          <line class="bar mid" x1="4" y1="12" x2="20" y2="12" />
          <line class="bar bot" x1="4" y1="17" x2="20" y2="17" />
        </g>
      </svg>
    </button>
    <nav id="mobile-menu-panel" class="mobile-menu-panel" aria-label="Menu">
      <section class="mobile-menu-section" data-section="search">
        <button class="mobile-menu-item mobile-menu-search" type="button">
          Cerca
          <svg class="mobile-menu-chevron" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
            <g fill="none" stroke="currentColor" stroke-width="1.8">
              <circle cx="8" cy="8" r="6.5" />
              <path d="M13 13l5.5 5.5" stroke-linecap="square" />
            </g>
          </svg>
        </button>
      </section>
      <section class="mobile-menu-section" data-section="days">
        <button class="mobile-menu-item" type="button" aria-expanded="false">
          Giorni {chevron}
        </button>
        <div class="mobile-menu-slot" data-slot="days" />
      </section>
      <section class="mobile-menu-section" data-section="tags">
        <button class="mobile-menu-item" type="button" aria-expanded="false">
          Tag {chevron}
        </button>
        <div class="mobile-menu-slot" data-slot="tags" />
      </section>
      <section class="mobile-menu-section" data-section="graph">
        <button class="mobile-menu-item" type="button" aria-expanded="false">
          Grafo {chevron}
        </button>
        <div class="mobile-menu-slot" data-slot="graph" />
      </section>
    </nav>
  </div>
)

MobileMenu.css = style
MobileMenu.afterDOMLoaded = script

export default (() => MobileMenu) satisfies QuartzComponentConstructor
