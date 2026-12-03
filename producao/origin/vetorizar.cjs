const fs = require("node:fs");
const path = require("node:path");
const { trace } = require("potrace");
const Jimp = require("jimp");

const [original, destino] = process.argv.slice(2);
async function vetorizar() {
  const raster = await Jimp.read(original);
  if (raster.bitmap.width !== 650 || raster.bitmap.height !== 800) {
    throw new Error("Use a imagem original de 650 × 800.");
  }
  // O recorte central toca a borda no raster. Abra um pixel na emenda
  // para obter dois sólidos sem alterar os demais contornos.
  for (let y = 326; y <= 336; y++) {
    const x = Math.round(484 - (y - 329) * 0.56);
    raster.setPixelColor(0x000000ff, x, y);
    raster.setPixelColor(0x000000ff, x + 1, y);
  }
  trace(raster, {
    blackOnWhite: false,
    threshold: 126,
    turdSize: 8,
    alphaMax: 0.93,
    optTolerance: 0.24,
    color: "#ffffff",
  }, (erro, svg) => {
    if (erro) throw erro;
    const d = svg.match(/<path d="([^"]+)"/)[1];
    const contornos = d.match(/M[^M]+/g).map(item => item.trim() + " Z");
    if (contornos.length !== 3) throw new Error("Esperadas três formas fechadas.");
    fs.writeFileSync(destino, svg.replace(/<path d="[^"]+"[^>]+\/>/, contornos.map(
      d => `<path fill="#ffffff" d="${d}"/>`
    ).join("\n")) + "\n");
    console.log(path.resolve(destino));
  });
}

vetorizar().catch(erro => { console.error(erro); process.exitCode = 1; });
