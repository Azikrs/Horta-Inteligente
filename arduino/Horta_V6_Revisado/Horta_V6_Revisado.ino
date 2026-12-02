#include <Arduino.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <stdio.h>
#include <string.h>
#include <avr/pgmspace.h>

// No Uno, os textos fixos ficam na memoria Flash, nao na RAM.
#define formatar(buffer, tamanho, formato, ...) \
  snprintf_P(buffer, tamanho, PSTR(formato), __VA_ARGS__)

LiquidCrystal_I2C lcd(0x27, 16, 2);

// Pinos e polaridades mantidos da etapa anterior (rele ativo em HIGH)
const int boia = 2;
const int rele = 13;

// Tempos em milissegundos
const unsigned long espera = 2000;
const unsigned long reposicao = 10000;
const unsigned long limite = 60000;
const unsigned long descanso = 60000;
const unsigned long trocaTela = 4000;
const unsigned long intervaloLCD = 250;
const unsigned long intervaloSerial = 1000;

// Controle da automacao
unsigned long inicio = 0;
unsigned long inicioTela = 0;
unsigned long ultimaAtualizacao = 0;
unsigned long ativacoes = 0;
unsigned long ultimaIteracao = 0;
// Contadores em segundos com resto em milissegundos.
// Continuam contando quando millis() volta a zero (~49,7 dias).
unsigned long tempoLigadoSeg = 0;
unsigned long tempoBombaSeg = 0;
unsigned long ultimaReposicaoSeg = 0;
unsigned int restoLigado = 0, restoBomba = 0, restoUltima = 0;

unsigned long inicioSequencia = 0;
unsigned long inicioNormal = 0;
bool confirmandoNormal = false;
bool lcdDisponivel = false;
unsigned long ultimaSerial = 0;

bool cicloAtivo = false;
bool protecao = false;
bool bombaLigada = false;
int tela = 0;

enum Fase { NORMAL, AGUARDANDO, REPONDO, PAUSA, PROTECAO };
Fase fase = NORMAL;

// Conteudo formatado de cada linha do LCD (16 caracteres)
char lcdLinha1[17] = "";
char lcdLinha2[17] = "";

// Fila de transmissao: evita esperar pela porta Serial
char pacote[384];
size_t tamanhoPacote = 0;
size_t posicaoPacote = 0;

void escreverLinha(int linha, const char* texto) {
  char centralizado[17];
  int tamanho = strlen(texto);
  if (tamanho > 16) tamanho = 16;
  int margem = (16 - tamanho) / 2;

  memset(centralizado, ' ', 16);
  memcpy(centralizado + margem, texto, tamanho);
  centralizado[16] = '\0';

  char* atual = linha == 0 ? lcdLinha1 : lcdLinha2;
  if (strcmp(atual, centralizado) == 0) return;

  strcpy(atual, centralizado);
  // O LCD virtual continua funcionando mesmo sem o LCD fisico.
  if (lcdDisponivel) {
    lcd.setCursor(0, linha);
    lcd.print(atual);
    #if defined(WIRE_HAS_TIMEOUT)
      if (Wire.getWireTimeoutFlag()) {
        Wire.clearWireTimeoutFlag();
        lcdDisponivel = false;
      }
    #endif
  }
}

// Sobrecarga para textos fixos na Flash.
void escreverLinha(int linha, const __FlashStringHelper* texto) {
  char buffer[17];
  strncpy_P(buffer, (PGM_P)texto, 16);
  buffer[16] = '\0';
  escreverLinha(linha, buffer);
}

void somarTempo(unsigned long delta, unsigned long& segundos,
                unsigned int& resto) {
  segundos += delta / 1000;
  unsigned int soma = resto + delta % 1000;
  segundos += soma / 1000;
  resto = soma % 1000;
}

void formatarTempo(unsigned long s, char* texto) {
  // Mantem o texto curto mesmo apos meses de funcionamento.
  if (s / 3600 >= 1000) {
    formatar(texto, 17, "%ud %02uh", (unsigned int)(uint16_t)(s / 86400),
             (unsigned int)((s / 3600) % 24));
  } else {
    formatar(texto, 17, "%02lu:%02lu:%02lu", s / 3600,
             (s / 60) % 60, s % 60);
  }
}

const char* nomeFase() {
  switch (fase) {
    case AGUARDANDO: return "AGUARDANDO";
    case REPONDO:    return "REPONDO";
    case PAUSA:      return "PAUSA";
    case PROTECAO:   return "PROTECAO";
    default:        return "NORMAL";
  }
}

void atualizarLCD(unsigned long restante) {
  char texto[17];
  char horario[17];
  unsigned int segundos = restante > descanso ? 60 : (unsigned int)((restante + 999) / 1000);

  if (fase != NORMAL) {
    switch (fase) {
      case AGUARDANDO:
        escreverLinha(0, F("Nivel baixo"));
        formatar(texto, sizeof(texto), "Aguardando: %us", segundos);
        break;
      case REPONDO:
        escreverLinha(0, F("Repondo agua..."));
        formatar(texto, sizeof(texto), "Restam: %us", segundos);
        break;
      case PAUSA:
        escreverLinha(0, F("Pausa na bomba"));
        formatar(texto, sizeof(texto), "Restam: %us", segundos);
        break;
      case PROTECAO:
        escreverLinha(0, F("MODO PROTECAO"));
        formatar(texto, sizeof(texto), "Restam: %us", segundos);
        break;
      default: return;
    }
    escreverLinha(1, texto);
    return;
  }

  switch (tela) {
    case 0:
      escreverLinha(0, F("Horta"));
      escreverLinha(1, F("Inteligente"));
      break;
    case 1:
      escreverLinha(0, F("Cuidando de tudo"));
      escreverLinha(1, F("automaticamente"));
      break;
    case 2:
      escreverLinha(0, F("Nivel da agua"));
      escreverLinha(1, F("Normal"));
      break;
    case 3:
      if (ativacoes <= 9999) {
        escreverLinha(0, F("Total de"));
        formatar(texto, sizeof(texto), "reposicoes: %lu", ativacoes);
      } else {
        escreverLinha(0, F("Total reposicoes"));
        formatar(texto, sizeof(texto), "%lu", ativacoes);
      }
      escreverLinha(1, texto);
      break;
    case 4:
      escreverLinha(0, F("Ultima reposicao"));
      formatarTempo(ultimaReposicaoSeg, horario);
      formatar(texto, sizeof(texto), "%.10s atras", horario);
      escreverLinha(1, texto);
      break;
    case 5:
      escreverLinha(0, F("Sistema ligado"));
      formatarTempo(tempoLigadoSeg, horario);
      escreverLinha(1, horario);
      break;
  }
}

// Monta um pacote completo a cada segundo e envia em partes,
// conforme o espaco disponivel no buffer da Serial.
void atualizarSerial(unsigned long agora, bool nivelBaixo,
                      unsigned long restante, unsigned long tempoCiclo) {
  if (posicaoPacote == tamanhoPacote &&
      agora - ultimaSerial >= intervaloSerial) {
    ultimaSerial = agora;
    long ultimaReposicao = ativacoes == 0 ? -1L : (long)ultimaReposicaoSeg;

    int tamanho = formatar(pacote, sizeof(pacote),
      "HORTA_V6;NIVEL_AGUA=%s;BOMBA=%s;FASE_AUTOMACAO=%s;"
      "TEMPO_RESTANTE_SEG=%lu;TEMPO_CICLO_SEG=%lu;"
      "TOTAL_REPOSICOES=%lu;ULTIMA_REPOSICAO_SEG=%ld;"
      "TEMPO_LIGADO_SEG=%lu;TEMPO_BOMBA_SEG=%lu;"
      "LCD_LINHA_1=%s;LCD_LINHA_2=%s\n",
      nivelBaixo ? "BAIXO" : "NORMAL",
      bombaLigada ? "LIGADA" : "DESLIGADA", nomeFase(),
      (restante + 999) / 1000, tempoCiclo / 1000,
      ativacoes, ultimaReposicao, tempoLigadoSeg, tempoBombaSeg,
      lcdLinha1, lcdLinha2);

    posicaoPacote = 0;
    tamanhoPacote = tamanho > 0 && (size_t)tamanho < sizeof(pacote)
                    ? (size_t)tamanho : 0;
  }

  if (posicaoPacote < tamanhoPacote) {
    int disponivel = Serial.availableForWrite();
    if (disponivel > 0) {
      size_t quantidade = tamanhoPacote - posicaoPacote;
      if (quantidade > (size_t)disponivel) quantidade = disponivel;
      posicaoPacote += Serial.write(
        (const uint8_t*)(pacote + posicaoPacote), quantidade);
    }
  }
}

void setup() {
  pinMode(boia, INPUT_PULLUP);
  digitalWrite(rele, LOW);
  pinMode(rele, OUTPUT);
  Serial.begin(9600);

  Wire.begin();
  #if defined(WIRE_HAS_TIMEOUT)
    Wire.setWireTimeout(25000, true);
  #endif
  // Se o LCD estiver ausente, a automacao e a Serial continuam.
  Wire.beginTransmission(0x27);
  lcdDisponivel = Wire.endTransmission() == 0;
  if (lcdDisponivel) {
    lcd.init();
    lcd.backlight();
    #if defined(WIRE_HAS_TIMEOUT)
      if (Wire.getWireTimeoutFlag()) {
        Wire.clearWireTimeoutFlag();
        lcdDisponivel = false;
      }
    #endif
  }
  escreverLinha(0, F("Horta"));
  escreverLinha(1, F("Inteligente"));

  inicioTela = millis();
  ultimaIteracao = 0;
}

void loop() {
  unsigned long agora = millis();
  bool nivelBaixo = digitalRead(boia) == LOW;
  bool ligarBomba = false;
  unsigned long restante = 0;
  unsigned long tempoCiclo = 0;
  Fase faseAnterior = fase;
  int telaAnterior = tela;

  // Soma o tempo em que o rele esteve acionado desde a ultima leitura.
  unsigned long delta = agora - ultimaIteracao;
  somarTempo(delta, tempoLigadoSeg, restoLigado);
  if (bombaLigada) somarTempo(delta, tempoBombaSeg, restoBomba);
  if (ativacoes > 0) somarTempo(delta, ultimaReposicaoSeg, restoUltima);
  ultimaIteracao = agora;
  fase = NORMAL;

  // Nivel normal desliga imediatamente, mas so rearma o limite
  // depois de 2 segundos continuamente normais (evita oscilacoes).
  if (!nivelBaixo) {
    if (!confirmandoNormal) {
      inicioNormal = agora;
      confirmandoNormal = true;
    }
    if (agora - inicioNormal >= espera) cicloAtivo = false;
  } else {
    // Tambem confirma uma normalizacao que terminou entre duas leituras.
    if (confirmandoNormal && agora - inicioNormal >= espera) {
      cicloAtivo = false;
    }
    confirmandoNormal = false;
  }

  if (protecao && agora - inicio >= descanso) protecao = false;

  if (protecao) {
    fase = PROTECAO;
    restante = descanso - (agora - inicio);
    tempoCiclo = limite;
  } else if (cicloAtivo && agora - inicio >= limite) {
    // O limite nao pode ser contornado por breves oscilacoes da boia.
    protecao = true;
    cicloAtivo = false;
    inicio = agora;
    fase = PROTECAO;
    restante = descanso;
    tempoCiclo = limite;
  } else if (nivelBaixo) {
    if (!cicloAtivo) {
      inicio = agora;
      inicioSequencia = agora;
      cicloAtivo = true;
    } else if (faseAnterior == NORMAL) {
      // Se o nivel caiu de novo, aguarda 2s antes de religar.
      inicioSequencia = agora;
    }

    tempoCiclo = agora - inicio;
    unsigned long tempo = agora - inicioSequencia;
    unsigned long etapa = tempo % (espera + reposicao);
    if (etapa < espera) {
      fase = tempo < espera ? AGUARDANDO : PAUSA;
      restante = espera - etapa;
    } else {
      fase = REPONDO;
      ligarBomba = true;
      restante = espera + reposicao - etapa;
    }
    // A contagem regressiva nunca promete mais tempo que o limite do ciclo.
    if (restante > limite - tempoCiclo) restante = limite - tempoCiclo;
  }

  if (ligarBomba && !bombaLigada) {
    ativacoes++;
    ultimaReposicaoSeg = 0;
    restoUltima = 0;
  }
  bombaLigada = ligarBomba;
  digitalWrite(rele, bombaLigada ? HIGH : LOW);

  if (fase != NORMAL || faseAnterior != NORMAL) {
    tela = 0;
    inicioTela = agora;
  } else if (agora - inicioTela >= trocaTela) {
    inicioTela = agora;
    tela = (tela + 1) % 6;
    if (tela == 4 && ativacoes == 0) tela = 5;
  }

  if (fase != faseAnterior || tela != telaAnterior ||
      agora - ultimaAtualizacao >= intervaloLCD) {
    ultimaAtualizacao = agora;
    atualizarLCD(restante);
  }

  atualizarSerial(agora, nivelBaixo, restante, tempoCiclo);
}
