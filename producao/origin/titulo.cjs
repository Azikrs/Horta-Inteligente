const fs = require("node:fs");
const path = require("node:path");
const { parse } = require("opentype.js");
const { Resvg } = require("@resvg/resvg-js");

const [arquivoFonte, destino, pastaRender] = process.argv.slice(2);
const fonte = parse(fs.readFileSync(arquivoFonte));
fonte.variation.set({ wght: 400 });
const vetor = fonte.getPath("ÉDEN", 0, 0, 46, { tracking: 320 });
const caixa = vetor.getBoundingBox();
const x = 120 - (caixa.x1 + caixa.x2) / 2;
const y = 36 - (caixa.y1 + caixa.y2) / 2;
const svg = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="72" viewBox="0 0 240 72">',
  `  <path fill="#e7ece5" transform="translate(${x} ${y})" d="${vetor.toPathData(4)}"/>`,
  "</svg>",
  "",
].join("\n");
fs.writeFileSync(destino, svg);
for (const [etapa, width] of [["animatic", 120], ["master", 240]]) {
  const imagem = new Resvg(svg, { fitTo: { mode: "width", value: width } });
  fs.writeFileSync(path.join(pastaRender, `titulo-${etapa}.png`), imagem.render().asPng());
}
