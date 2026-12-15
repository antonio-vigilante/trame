// Colore per mese, condiviso dal filo del tempo, dal grafo e dalla nuvola dei tag:
// tinte tenui che girano lungo l'anno. Con alpha < 1 si ottiene la versione trasparente.
export const monthColor = (m: number, alpha = 1) =>
  alpha < 1
    ? `hsla(${(m * 30 + 200) % 360}, 45%, 50%, ${alpha})`
    : `hsl(${(m * 30 + 200) % 360}, 45%, 50%)`
