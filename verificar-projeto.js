"use strict";

const arquivos = require("node:fs");
const caminho = require("node:path");
const { spawnSync } = require("node:child_process");

const diretorioProjeto = __dirname;
const arquivosObrigatorios = [
  "index.html",
  "origin.css",
  "recursos/origin/living-leaf.svg",
  "recursos/origin/eden.svg",
  "recursos/origin/nature-logo.mp3",
  "estilos.css",
  "interface-edition.css",
  "liquid-motion.css",
  "experience-refinement.css",
  "music-experience.css",
  "aplicativo.js",
  "precarregamento.js",
  "configuracoes-aplicativo.js",
  "biblioteca-musical.js",
  "configuracoes.js",
  "notificacoes.js",
  "notificacoes-interface.js",
  "ambiente-notificacoes.js",
  "ambiente-cristal.js",
  "crystal-player.js",
  "simulador.js",
  "serial-arduino.js",
  "fonte-serial.js",
  "telemetria-v5.js",
  "parser-v6.js",
  "sons.js",
  "paisagem-sonora.js",
  "interface-sistema.js",
  "estacao.js",
  "inicializacao.js",
  "principal.js",
  "santuario-3d/cena.js",
  "santuario-3d/interface.js",
  "santuario-3d/modelo.js",
  "santuario-3d/vendor.js",
  "santuario-3d/visual.css",
  "santuario-3d/experiencia/estado.js",
  "santuario-3d/experiencia/capitulos.js",
  "santuario-3d/experiencia/lcd.js",
  "santuario-3d/experiencia/visor-estufa.js",
  "santuario-3d/experiencia/conteudo.js",
  "santuario-3d/experiencia/flow.js",
  ...["bancada","boia-0","boia-1"].map(vista=>`recursos/apresentacao/inspection-${vista}.webp`),
  "santuario-3d/experiencia/interface.js",
  "santuario-3d/experiencia/visual.css",
  "santuario-3d/experiencia/ritmo.js",
  "santuario-3d/experiencia/bancada.js",
  "santuario-3d/experiencia/pecas-vistas.js",
  ...[0, 1, 2, 3].map((vista) => `recursos/apresentacao/bancada-${vista}.webp`),
  "recursos/apresentacao/santuario.webp",
  "santuario-3d/studio/interface.js",
  "santuario-3d/studio/cena.js",
  "santuario-3d/studio/visual.css",
  "santuario-3d/studio/uno-asset.js",
  "santuario-3d/studio/small-asset.js",
  "santuario-3d/studio/wizja-asset.js",
  "recursos/inspection/tres-quartos.jpg",
  "recursos/inspection/conectores.jpg",
  "recursos/inspection/pinos.jpg",
  "recursos/icone-eden.ico",
  "recursos/icone-eden.svg",
  "package.json",
  "package-lock.json",
  "forge.config.js",
];

const ausentes = arquivosObrigatorios.filter(
  (nomeArquivo) => !arquivos.existsSync(caminho.join(diretorioProjeto, nomeArquivo)),
);

if (ausentes.length) {
  console.error(`Arquivos obrigatórios ausentes:\n- ${ausentes.join("\n- ")}`);
  process.exitCode = 1;
  return;
}

const arquivosJavaScript = arquivosObrigatorios.filter((nome) => nome.endsWith(".js"));
for (const nomeArquivo of arquivosJavaScript) {
  const resultado = spawnSync(
    process.execPath,
    ["--check", caminho.join(diretorioProjeto, nomeArquivo)],
    { encoding: "utf8" },
  );
  if (resultado.status !== 0) {
    console.error(`Falha de sintaxe em ${nomeArquivo}:`);
    console.error(resultado.stderr.trim());
    process.exitCode = 1;
  }
}

const html = arquivos.readFileSync(caminho.join(diretorioProjeto, "index.html"), "utf8");
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((correspondencia) => correspondencia[1]);
const idsDuplicados = [...new Set(ids.filter((id, indice) => ids.indexOf(id) !== indice))];
if (idsDuplicados.length) {
  console.error(`IDs duplicados no HTML: ${idsDuplicados.join(", ")}`);
  process.exitCode = 1;
}

const elementosAudio = [...html.matchAll(/<audio\b/gi)];
if (elementosAudio.length !== 1 || !html.includes('id="audio-estacao"')) {
  console.error("A Estação deve possuir exatamente um elemento de áudio central.");
  process.exitCode = 1;
}

const fontesAudioRenderer = [
  "sons.js",
  "estacao.js",
  "inicializacao.js",
  "interface-sistema.js",
]
  .map((nome) => arquivos.readFileSync(caminho.join(diretorioProjeto, nome), "utf8"))
  .join("\n");
if (/\bnew\s+Audio\s*\(|createElement\s*\(\s*["']audio["']\s*\)/i.test(fontesAudioRenderer)) {
  console.error("Foi encontrado um segundo player de áudio criado por JavaScript.");
  process.exitCode = 1;
}

const pacote = JSON.parse(arquivos.readFileSync(caminho.join(diretorioProjeto, "package.json"), "utf8"));
if (pacote.main !== "aplicativo.js" || pacote.scripts?.start !== "electron-forge start") {
  console.error("O ponto de entrada ou o comando npm start do Electron está incorreto.");
  process.exitCode = 1;
}

const fontesSemDependencias = [
  "index.html",
  "estacao.js",
  "configuracoes.js",
  "configuracoes-aplicativo.js",
].map((nome) => arquivos.readFileSync(caminho.join(diretorioProjeto, nome), "utf8")).join("\n");
if (/crossfade|fade entre músicas/i.test(fontesSemDependencias)) {
  console.error("A lógica antiga de crossfade ainda aparece no player ou nas configurações.");
  process.exitCode = 1;
}

if (!process.exitCode) {
  console.log(`Projeto verificado: ${arquivosObrigatorios.length} arquivos presentes e ${arquivosJavaScript.length} scripts válidos.`);
}
