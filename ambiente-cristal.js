(function prepararCristalDoAmbiente() {
  "use strict";

  const ambiente = document.getElementById("modo-ambiente");
  const relogio = ambiente.querySelector(".ambiente-relogio");
  const hora = relogio.querySelector("time");
  const cenario = ambiente.querySelector(".ambiente-cena img");
  const vidro = document.getElementById("ambiente-relogio-cristal");
  const player = document.getElementById("ambiente-player");
  const central = document.getElementById("central-notificacoes");
  const lista = document.getElementById("central-lista");
  const barra = document.getElementById("ambiente-progresso");
  const superficie = vidro.getContext("2d");
  const molde = document.createElement("canvas");
  const amostra = document.createElement("canvas");
  const mascara = molde.getContext("2d", { willReadFrequently: true });
  const cena = amostra.getContext("2d", { willReadFrequently: true });
  const limitado = (valor, maximo = 1) => Math.min(maximo, Math.max(0, valor));
  // O recorte segue uma folha da jiboia no enquadramento fixo, em 960 × 600.
  const folha = new Path2D("M465 178Q475 180 483 179Q493 179 501 185Q509 192 504 203L498 207Q490 207 483 200L479 194Q472 189 465 178Z");
  let quadro, assinatura, imagemAnterior;

  function fotografiaNoRelogio(caixa, foto, escala) {
    cena.setTransform(escala, 0, 0, escala, 0, 0);
    cena.clearRect(0, 0, caixa.width, caixa.height);
    cena.drawImage(cenario, foto.left - caixa.left, foto.top - caixa.top, foto.width, foto.height);
    return cena.getImageData(0, 0, amostra.width, amostra.height).data;
  }

  function mascaraDaFolha(caixa, foto, escala, digitos) {
    if (!/\/santuario(?:-(?:noite|entardecer))?\.webp$/.test(cenario.currentSrc)) return null;
    mascara.resetTransform();
    mascara.clearRect(0, 0, molde.width, molde.height);
    mascara.setTransform(foto.width * escala / 960, 0, 0, foto.height * escala / 600,
      (foto.left - caixa.left) * escala, (foto.top - caixa.top) * escala);
    mascara.fill(folha);
    const recorte = mascara.getImageData(0, 0, molde.width, molde.height).data;
    let glifos = 0, cobertos = 0;
    for (let i = 3; i < digitos.length; i += 4) {
      glifos += digitos[i];
      cobertos += digitos[i] * recorte[i] / 255;
    }
    const proporcao = cobertos / glifos;
    return proporcao > .004 && proporcao < .095 ? recorte : null;
  }

  function desenharRelogio(foto) {
    const caixa = relogio.getBoundingClientRect();
    if (!caixa.width || !caixa.height) return;
    const estilo = getComputedStyle(hora);
    const proxima = [hora.textContent, estilo.fontSize, estilo.fontWeight, caixa.width, caixa.height,
      foto.left - caixa.left, foto.top - caixa.top, foto.width, foto.height].map(valor =>
      typeof valor === "number" ? Math.round(valor * 4) : valor).join(":");
    if (assinatura === proxima && imagemAnterior === cenario.currentSrc) return;
    const escala = Math.min(1.5, Math.max(1, devicePixelRatio));
    const largura = Math.ceil(caixa.width * escala);
    const altura = Math.ceil(caixa.height * escala);
    vidro.width = molde.width = amostra.width = largura;
    vidro.height = molde.height = amostra.height = altura;
    mascara.setTransform(escala, 0, 0, escala, 0, 0);
    mascara.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
    mascara.letterSpacing = estilo.letterSpacing;
    mascara.fillStyle = "#fff";
    const texto = hora.textContent;
    const larguraTexto = mascara.measureText(texto);
    const x = (caixa.width + larguraTexto.actualBoundingBoxLeft - larguraTexto.actualBoundingBoxRight) / 2;
    const y = (caixa.height + larguraTexto.actualBoundingBoxAscent - larguraTexto.actualBoundingBoxDescent) / 2;
    mascara.fillText(texto, x, y);
    const digitos = mascara.getImageData(0, 0, largura, altura).data;
    const fundo = fotografiaNoRelogio(caixa, foto, escala);
    const recorte = mascaraDaFolha(caixa, foto, escala, digitos);
    const imagem = superficie.createImageData(largura, altura);
    const passo = Math.max(2, Math.round(2.5 * escala));
    const maxX = largura - 1, maxY = altura - 1;
    for (let py = 0; py < altura; py++) {
      const linha = py * largura;
      const luzVertical = 1 - py / altura;
      const cima = Math.max(0, py - passo) * largura;
      const baixo = Math.min(maxY, py + passo) * largura;
      for (let px = 0; px < largura; px++) {
        const indice = (linha + px) * 4;
        const alfa = digitos[indice + 3];
        if (!alfa) continue;
        const nx = (digitos[(linha + Math.max(0, px - passo)) * 4 + 3] -
          digitos[(linha + Math.min(maxX, px + passo)) * 4 + 3]) / 255;
        const ny = (digitos[(cima + px) * 4 + 3] - digitos[(baixo + px) * 4 + 3]) / 255;
        const desvio = 5.5 * escala;
        const bx = Math.round(limitado(px - nx * desvio + 1.5, maxX));
        const by = Math.round(limitado(py - ny * desvio - 2, maxY));
        const pixel = (by * largura + bx) * 4;
        const luma = (fundo[pixel] * .22 + fundo[pixel + 1] * .71 + fundo[pixel + 2] * .07) / 255;
        const reflexo = limitado(-nx * .18 - ny * .29);
        const biselEscuro = limitado(nx * .08 + ny * .13);
        const face = .38 + .23 * (1 - luma) + .12 * luzVertical;
        const tinta = limitado(face + reflexo - biselEscuro);
        imagem.data[indice] = fundo[pixel] * (1 - tinta) + 226 * tinta + 22 * reflexo;
        imagem.data[indice + 1] = fundo[pixel + 1] * (1 - tinta) + 246 * tinta + 8 * reflexo;
        imagem.data[indice + 2] = fundo[pixel + 2] * (1 - tinta) + 241 * tinta + 12 * reflexo;
        imagem.data[indice + 3] = recorte ? alfa * (1 - .94 * recorte[indice + 3] / 255) : alfa;
      }
    }
    superficie.putImageData(imagem, 0, 0);
    assinatura = proxima;
    imagemAnterior = cenario.currentSrc;
    relogio.dataset.cristal = "";
  }

  function intensidadeDeFundo(caixa, foto) {
    const amostrador = document.createElement("canvas");
    amostrador.width = amostrador.height = 12;
    const ctx = amostrador.getContext("2d", { willReadFrequently: true });
    const fator = cenario.naturalWidth / foto.width;
    ctx.drawImage(cenario, (caixa.left - foto.left) * fator, (caixa.top - foto.top) * fator,
      caixa.width * fator, caixa.height * fator, 0, 0, 12, 12);
    const cores = ctx.getImageData(0, 0, 12, 12).data;
    let claridade = 0;
    for (let i = 0; i < cores.length; i += 4) {
      const luma = (cores[i] * .22 + cores[i + 1] * .71 + cores[i + 2] * .07) / 255;
      claridade += luma ** 2;
    }
    return Math.sqrt(claridade / 144);
  }

  function atualizarMaterial(alvo, amostrado, foto, raio) {
    if (!amostrado?.offsetWidth || !amostrado.offsetHeight) return;
    const nivel = intensidadeDeFundo(amostrado.getBoundingClientRect(), foto);
    alvo.style.setProperty("--cristal-contraste", (.19 + nivel * .42).toFixed(2));
    document.dispatchEvent(new CustomEvent("geometriacristalambiente", { detail: {
      alvo, raio, largura: amostrado.offsetWidth, altura: amostrado.offsetHeight,
    } }));
  }

  function redesenhar() {
    quadro = null;
    if (ambiente.hidden || ambiente.inert || !cenario.complete || !cenario.naturalWidth) return;
    const { altoContraste, transparenciasAtivas, efeitosFundoAtivos } = document.documentElement.dataset;
    if (altoContraste === "true" || transparenciasAtivas === "false" || efeitosFundoAtivos === "false") return;
    const foto = cenario.getBoundingClientRect();
    desenharRelogio(foto);
    atualizarMaterial(player, player, foto, 25);
    atualizarMaterial(central, lista.firstElementChild, foto, 24);
  }

  function agendar() {
    if (!quadro && !ambiente.hidden && !ambiente.inert) quadro = requestAnimationFrame(redesenhar);
  }

  function atualizarBarra() {
    const minimo = Number(barra.min);
    const total = Number(barra.max) - minimo;
    barra.style.setProperty("--ambiente-avanco", `${total > 0 ? (Number(barra.value) - minimo) / total * 100 : 0}%`);
  }

  document.addEventListener("estadomusicaatualizado", atualizarBarra);
  barra.addEventListener("input", atualizarBarra);
  document.addEventListener("mudancamodoambiente", () => { atualizarBarra(); agendar(); });
  if (!superficie || !mascara || !cena) return;
  const observarTamanho = new ResizeObserver(agendar);
  for (const alvo of [relogio, cenario, player, central]) observarTamanho.observe(alvo);
  new MutationObserver(agendar).observe(hora, { childList: true });
  new MutationObserver(agendar).observe(lista, { childList: true });
  new MutationObserver(agendar).observe(document.documentElement, {
    attributes: true, attributeFilter: ["data-transparencias-ativas", "data-alto-contraste", "data-efeitos-fundo-ativos"],
  });
  cenario.addEventListener("load", agendar);
  ambiente.addEventListener("scroll", agendar, { passive: true });
})();
