"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { criarServicoConfiguracoes } = require("../configuracoes-aplicativo");

async function criarPerfil(t) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "horta perfil á-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  return dir;
}

test("preferências anteriores migram e um minuto, volume e biblioteca sobrevivem à reabertura", async t => {
  const dir = await criarPerfil(t);
  const arquivo = path.join(dir, "configuracoes.json");
  await fs.writeFile(arquivo, JSON.stringify({ versaoEsquema: 1, interface: { modoAmbienteMinutos: 2 } }));
  const servico = criarServicoConfiguracoes(dir);
  const anterior = await servico.carregar();
  assert.equal(anterior.versaoEsquema, 2);
  assert.equal(anterior.interface.modoAmbienteMinutos, 2);
  const pasta = path.join(dir, "Músicas de teste");
  await fs.mkdir(pasta);
  await servico.atualizarPastaBiblioteca(pasta);
  await servico.salvarDoRenderer({
    interface: { modoAmbienteMinutos: 1 },
    audio: { musica: { volume: 0.35 } },
    estacao: { pastaBiblioteca: path.join(dir, "Outra pasta") },
  });
  await servico.finalizar();
  const restaurado = await criarServicoConfiguracoes(dir).carregar();
  assert.equal(restaurado.interface.modoAmbienteMinutos, 1);
  assert.equal(restaurado.audio.musica.volume, 0.35);
  assert.equal(restaurado.estacao.pastaBiblioteca, pasta);
});

test("configuração corrompida é preservada e o perfil volta a abrir com os padrões", async t => {
  const dir = await criarPerfil(t);
  const arquivo = path.join(dir, "configuracoes.json");
  const original = '{"preferencia":';
  await fs.writeFile(arquivo, original);
  const ajustes = await criarServicoConfiguracoes(dir).carregar();
  assert.equal(ajustes.interface.modoAmbienteMinutos, 0);
  const copia = (await fs.readdir(dir)).find(nome => nome.startsWith("configuracoes.json.corrompido-"));
  assert.ok(copia);
  assert.equal(await fs.readFile(path.join(dir, copia), "utf8"), original);
  assert.equal(JSON.parse(await fs.readFile(arquivo, "utf8")).versaoEsquema, 2);
});
