const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const fs = require("node:fs");
const Module = require("node:module");
const os = require("node:os");
const path = require("node:path");
const { setTimeout: esperar } = require("node:timers/promises");
const { app, BrowserWindow, dialog } = require("electron");
const { linhaV6 } = require("../testes/fixture-v6");

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "horta-sessao-"));
const saida = path.resolve(process.argv[2] ?? path.join(pasta, "sessao.jsonl"));
const duracao = Number(process.argv[3] ?? 3600);
if (!Number.isInteger(duracao) || duracao < 10) throw new Error("Duração inválida em segundos.");
const log = dados => fs.appendFileSync(saida, JSON.stringify(dados) + "\n");
app.setPath("userData", path.join(pasta, "perfil"));
app.disableHardwareAcceleration();
app.commandLine.appendSwitch("disable-webgl");
app.commandLine.appendSwitch("disable-renderer-backgrounding");
app.commandLine.appendSwitch("disable-backgrounding-occluded-windows");
app.commandLine.appendSwitch("proxy-server", "http://127.0.0.1:9");
app.commandLine.appendSwitch("mute-audio");
delete process.env.HORTA_PORTA_SERIAL;

// Faixa ambiente sintética, gerada em pasta temporária e com duração de 60 s.
const som = Buffer.alloc(44 + 8000 * 2 * 60);
som.write("RIFF"); som.writeUInt32LE(som.length - 8, 4); som.write("WAVEfmt ", 8);
som.writeUInt32LE(16, 16); som.writeUInt16LE(1, 20); som.writeUInt16LE(1, 22);
som.writeUInt32LE(8000, 24); som.writeUInt32LE(16000, 28); som.writeUInt16LE(2, 32);
som.writeUInt16LE(16, 34); som.write("data", 36); som.writeUInt32LE(som.length - 44, 40);
for (let i = 44; i < som.length; i += 2) som.writeInt16LE(Math.round(550 * Math.sin(i * .08)), i);
const biblioteca = path.join(pasta, "biblioteca");
fs.mkdirSync(biblioteca);
fs.writeFileSync(path.join(biblioteca, "Sessão de validação.wav"), som);
dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [biblioteca] });

let porta;
class PortaSimulada extends EventEmitter {
  static async list() { return [{ path: "COM22", vendorId: "2341" }]; }
  constructor(opcoes) { super(); porta = this; assert.equal(opcoes.baudRate, 9600); }
  open(callback) { this.isOpen = true; callback(); }
  close(callback) { this.isOpen = false; this.emit("close"); callback?.(); }
}
const carregar = Module._load;
Module._load = function (nome, ...args) {
  if (nome === "serialport") return { SerialPort: PortaSimulada };
  return carregar.call(this, nome, ...args);
};
require("../aplicativo");
Module._load = carregar;

async function aguardar(consultar, descricao) {
  for (let tentativa = 0; tentativa < 140; tentativa++) {
    if (await consultar()) return;
    await esperar(100);
  }
  throw new Error(descricao);
}

async function verificar() {
  await aguardar(() => BrowserWindow.getAllWindows().length, "Janela indisponível");
  const janela = BrowserWindow.getAllWindows()[0];
  const web = janela.webContents;
  const erros = [];
  web.on("render-process-gone", (_, dados) => erros.push(dados.reason));
  web.on("console-message", (_, dados) => { if (dados.level === "error") erros.push(dados.message); });
  web.debugger.attach("1.3");
  const c = (nome, dados) => web.debugger.sendCommand(nome, dados);
  const ev = script => web.executeJavaScript(script, true);
  let externos = 0;
  web.debugger.on("message", (_, metodo, dados) => {
    if (metodo === "Network.requestWillBeSent" && /^https?:/i.test(dados.request.url)) externos++;
  });
  await c("Network.enable");
  await c("Network.setBlockedURLs", { urls: ["http://*", "https://*"] });
  await c("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await aguardar(() => porta?.isOpen, "Porta simulada indisponível");
  const fases = ["NORMAL", "AGUARDANDO", "REPONDO", "PAUSA", "PROTECAO"];
  let enviados = 0;
  function enviar() {
    if (!porta.isOpen) return;
    const linha = linhaV6(fases[Math.floor(enviados / 12) % fases.length], { TEMPO_LIGADO_SEG: enviados }) + "\n";
    porta.emit("data", Buffer.from(linha.slice(0, 87)));
    porta.emit("data", Buffer.from(linha.slice(87)));
    enviados++;
  }
  const serial = setInterval(enviar, 1000);
  enviar();
  try {
    await aguardar(() => ev('document.body.classList.contains("painel-visivel")'), "Inicialização bloqueada");
    await ev('document.querySelector("[data-abrir-pagina=estacao]").click()');
    await aguardar(() => ev('document.body.dataset.paginaAtiva==="estacao"'), "Estação indisponível");
    await ev('document.querySelector("#botao-escolher-pasta-vazio").click()');
    await aguardar(() => ev('Boolean(document.querySelector("[data-tocar-faixa]"))'), "Falha ao indexar biblioteca");
    await ev('document.querySelector("[data-tocar-faixa]").click()');
    await aguardar(() => ev('HortaInteligente.estacao.obterEstado().tocando'), "Reprodução indisponível");
    const inicio = Date.now();
    const rotas = ["#nav-santuario", "[data-abrir-pagina=dashboard]", "#nav-santuario-ambiente", "[data-abrir-pagina=estacao]"];
    let ciclos = 0;
    const passos = Math.ceil(duracao / 60);
    for (let i = 0; i <= passos; i++) {
      const agora = Date.now();
      if (i === passos) clearInterval(serial);
      const telemetria = await ev("ponteHorta.serial.diagnostico()");
      const musica = await ev("HortaInteligente.estacao.obterEstado().tocando");
      const m = app.getAppMetrics();
      log({ ms: agora - inicio, enviados, validos: telemetria.validos, rejeitados: telemetria.rejeitados,
        memoriaKiB: m.reduce((s, p) => s + p.memory.workingSetSize, 0),
        cpuSegundos: m.reduce((s, p) => s + p.cpu.cumulativeCPUUsage, 0), musica, externos });
      assert.ok(telemetria.validos >= enviados - (i === passos ? 0 : 1));
      assert.equal(telemetria.rejeitados, 0);
      assert.ok(musica);
      assert.deepEqual(erros, []);
      if (i === passos) break;
      const alvo = rotas[i % rotas.length];
      await ev(`document.querySelector(${JSON.stringify(alvo)}).click()`);
      await esperar(420);
      ciclos++;
      await esperar(Math.max(0, inicio + Math.min(duracao, (i + 1) * 60) * 1000 - Date.now()));
    }
    assert.ok(Date.now() - inicio >= duracao * 1000);
    assert.equal(externos, 0);
    janela.close();
    await aguardar(() => !porta.isOpen, "A porta continuou aberta após fechar");
    log({ passou: true, ciclos, duracaoMs: Date.now() - inicio, fonte: "Serial simulada" });
  } finally {
    clearInterval(serial);
  }
}

// A aplicação chama quit() ao fechar a última janela. O ensaio ainda precisa
// comprovar a liberação da porta e gravar o resultado antes de sair.
app.on("before-quit", evento => evento.preventDefault());
verificar().then(() => app.exit(0), erro => { log({ erro: erro.message }); app.exit(1); });
