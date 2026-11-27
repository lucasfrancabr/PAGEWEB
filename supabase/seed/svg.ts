/**
 * Fotos ilustrativas geradas em SVG (escopo: "imagens ilustrativas geradas, sem fotos reais").
 * Sem pessoas, marcas ou lugares reais: só formas geométricas de um prédio genérico.
 */
type Fase = "antes" | "durante" | "depois";

const CORES = { laranja: "#F47A20", azul: "#1B5FC1", preto: "#000000", dourado: "#C89B3C", branco: "#FFFFFF" };

export function svgFoto(indice: number, fase: Fase, legenda: string, tema: "fachada" | "cobertura" | "canteiro"): string {
  const ceu = fase === "antes" ? "#9DB4C8" : "#BFD9F2";
  const pastilha = fase === "depois" ? "#E9EEF3" : fase === "durante" ? "#D4DAE0" : "#C9CFD6";
  const janelas: string[] = [];
  for (let andar = 0; andar < 9; andar++) {
    for (let col = 0; col < 4; col++) {
      const x = 150 + col * 75, y = 70 + andar * 42;
      janelas.push(`<rect x="${x}" y="${y}" width="40" height="24" rx="2" fill="#5E7A93"/>`);
      if (fase === "antes" && (andar * 4 + col + indice) % 7 === 0) {
        janelas.push(`<rect x="${x + 44}" y="${y + 4}" width="18" height="12" fill="#8A6F5A" opacity="0.8"/>`); // pastilhas destacadas
      }
    }
  }
  const balancim = fase === "durante" && tema !== "cobertura"
    ? `<line x1="210" y1="40" x2="210" y2="${140 + (indice % 5) * 40}" stroke="${CORES.preto}" stroke-width="2"/>
       <line x1="370" y1="40" x2="370" y2="${140 + (indice % 5) * 40}" stroke="${CORES.preto}" stroke-width="2"/>
       <rect x="200" y="${140 + (indice % 5) * 40}" width="180" height="14" fill="${CORES.laranja}"/>
       <rect x="120" y="40" width="340" height="400" fill="none" stroke="${CORES.dourado}" stroke-width="3" stroke-dasharray="8 6"/>`
    : "";
  const cobertura = tema === "cobertura"
    ? `<rect x="120" y="40" width="340" height="18" fill="${fase === "antes" ? "#6B5B4B" : fase === "depois" ? "#A9B4BE" : "#2F2F2F"}"/>
       ${fase === "antes" ? '<circle cx="200" cy="49" r="7" fill="#8A7A6A"/><circle cx="320" cy="47" r="5" fill="#8A7A6A"/>' : ""}`
    : "";
  const canteiro = tema === "canteiro"
    ? `<rect x="40" y="400" width="90" height="40" fill="${CORES.azul}"/><rect x="470" y="410" width="80" height="30" fill="${CORES.dourado}"/>`
    : "";
  const texto = legenda.replace(/[<&>]/g, " ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 500" role="img" aria-label="Ilustração: ${texto}">
<rect width="600" height="500" fill="${ceu}"/>
<rect x="0" y="440" width="600" height="60" fill="#7A8A6A"/>
<rect x="120" y="50" width="340" height="390" fill="${pastilha}" stroke="#7D8790" stroke-width="2"/>
${janelas.join("")}
${cobertura}${balancim}${canteiro}
<rect x="0" y="0" width="600" height="28" fill="${CORES.preto}" opacity="0.75"/>
<text x="12" y="19" font-family="Arial, sans-serif" font-size="13" fill="${CORES.branco}">Ilustração gerada — ${fase.toUpperCase()} · dados fictícios</text>
</svg>`;
}
