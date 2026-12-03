"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { normalizarHistorico, observarHorta, resumoPorOrigem } = require("../notificacoes");
const { criarServicoConfiguracoes } = require("../configuracoes-aplicativo");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

function cenario() {
  let sequencia = 0;
  let pendente;
  const eventos = [];
  const fluxo = observarHorta({
    publicar: novos => eventos.push(...novos),
    id: () => String(++sequencia),
    agendar: executar => (pendente = executar),
    cancelar: () => { pendente = null; },
  });
  fluxo.mudarFonte(false);
  const inicio = Date.now() - 10000;
  return {
    ...fluxo, eventos, vencer: () => pendente?.(),
    leitura(fase, nivel, bombaLigada, ms, continua = true) {
      fluxo.receber({ versao: "V6", fase, nivel, bombaLigada, recebidoEm: inicio + ms }, continua, false);
    },
  };
}

test("agrupa nível e primeira partida e só conclui com nível normal confirmado", () => {
  const fluxo = cenario();
  fluxo.leitura("NORMAL", "NORMAL", false, 0, false);
  fluxo.leitura("AGUARDANDO", "BAIXO", false, 500);
  fluxo.leitura("REPONDO", "BAIXO", true, 2500);
  fluxo.leitura("REPONDO", "BAIXO", true, 3000);
  fluxo.leitura("PAUSA", "BAIXO", false, 3800);
  fluxo.leitura("NORMAL", "NORMAL", false, 4000);
  fluxo.leitura("AGUARDANDO", "BAIXO", false, 4100);
  fluxo.leitura("NORMAL", "NORMAL", false, 5100);
  assert.deepEqual(fluxo.eventos.map(e => e.type), ["conexao", "nivel", "inicio"]);
  fluxo.leitura("NORMAL", "NORMAL", false, 7100);
  assert.equal(fluxo.eventos.at(-1).type, "conclusao");
  assert.equal(new Set(fluxo.eventos.slice(1).map(e => e.groupId)).size, 1);
});

test("proteção é imediata, volta da telemetria depende de perda observada e a origem é isolada", () => {
  const fluxo = cenario();
  fluxo.leitura("REPONDO", "BAIXO", true, 0, false);
  fluxo.leitura("REPONDO", "BAIXO", true, 500);
  fluxo.leitura("PROTECAO", "BAIXO", false, 1000);
  assert.equal(fluxo.eventos.at(-1).severity, "critica");
  fluxo.leitura("NORMAL", "NORMAL", false, 1500);
  fluxo.indisponivel("desconectado");
  fluxo.leitura("NORMAL", "NORMAL", false, 2500, false);
  fluxo.vencer();
  fluxo.indisponivel("desatualizado");
  fluxo.indisponivel("desatualizado");
  fluxo.vencer();
  fluxo.leitura("NORMAL", "NORMAL", false, 8000, false);
  assert.deepEqual(fluxo.eventos.map(e => e.type), ["conexao", "protecao", "retorno", "indisponivel", "retorno"]);
  fluxo.mudarFonte(true);
  fluxo.leitura("REPONDO", "BAIXO", true, 8700, false);
  assert.equal(fluxo.eventos.at(-1).meta.demonstracao, true);
});

test("histórico persiste no serviço atômico, com leitura e dispensa independentes", async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "horta-notificacoes-"));
  t.after(() => fs.rm(dir, { force: true, recursive: true }));
  const fluxo = cenario();
  fluxo.leitura("NORMAL", "NORMAL", false, 0, false);
  fluxo.leitura("PROTECAO", "BAIXO", false, 1000);
  const [conexao, protecao] = fluxo.eventos;
  const historico = [
    { ...conexao, dismissedAt: Date.now() },
    protecao,
    { ...conexao, id: "expirado", occurredAt: Date.now() - 31 * 86400000 },
  ];
  const servico = criarServicoConfiguracoes(dir);
  await servico.salvarDoRenderer({ notificacoes: { historico, naoPerturbe: true } });
  const restaurado = (await criarServicoConfiguracoes(dir).carregar()).notificacoes;
  assert.equal(restaurado.naoPerturbe, true);
  assert.equal(restaurado.historico.length, 2);
  assert.equal(restaurado.historico[0].readAt, null);
  assert.ok(restaurado.historico[0].dismissedAt);
  assert.deepEqual(resumoPorOrigem(restaurado.historico).painel, { naoLidas: 1, prioridade: "critica" });
  assert.equal(normalizarHistorico(Array.from({ length: 301 }, (_, i) => ({ ...protecao, id: `item-${i}` }))).length, 300);
});
