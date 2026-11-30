#include <Arduino.h>
#include <Wire.h>
#include <hd44780.h>
#include <hd44780ioClass/hd44780_I2Cexp.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

// HORTA INTELIGENTE V5 - Arduino Uno
// Ajustes de bancada: confirmar as polaridades antes de alimentar a bomba.
const byte boia = 2, rele = 13;
const bool releAtivoLOW = false;  // Mantido da V4 (HIGH liga).
const bool nivelBaixoLOW = true;  // Mantido da V4 (D2 fechado com GND = baixo).
const uint32_t tempoMaximo = 10000UL; // Limite de teste; calibrar pela vazao.
const uint32_t tempoConfirmacao = 1000UL;
const uint32_t tempoRearme = 5000UL;
const uint32_t tempoPagina = 4000UL;

hd44780_I2Cexp lcd;
bool bomba = false, erro = false, pronta = true, anterior = false;
bool lcdOK = false;
uint32_t inicioBomba = 0, inicioNivel = 0;
uint32_t ativacoes = 0, segundos = 0, marcoSegundo = 0, ultimaAtivacao = 0;
uint32_t ultimoSerial = 0, ultimoLCD = 0, inicioPagina = 0;
byte pagina = 0, ultimoEstado = 255, estadoLCD = 255;
char cacheLCD[2][17] = {};

// Estado de saida comandado (nao mede fluxo real de agua).
void acionar(bool ligar) {
  digitalWrite(rele, (ligar == releAtivoLOW) ? LOW : HIGH);
  bomba = ligar;
}

bool nivelBaixo() {
  return digitalRead(boia) == (nivelBaixoLOW ? LOW : HIGH);
}

// Todas as comparacoes de tempo usam subtracao sem sinal (millis pode virar).
void controlar(uint32_t agora, bool baixo) {
  if (baixo != anterior) {
    anterior = baixo;
    inicioNivel = agora;
  }
  if (bomba) {
    // O limite tem prioridade caso os dois eventos ocorram juntos.
    if (agora - inicioBomba >= tempoMaximo) {
      acionar(false);
      erro = true;
    } else if (!baixo) {
      acionar(false);
    }
  }
  // Nao tentar novamente enquanto o nivel continuar baixo.
  if (!pronta && !baixo && agora - inicioNivel >= tempoRearme) {
    pronta = true;
    erro = false;
  }
  if (pronta && baixo && agora - inicioNivel >= tempoConfirmacao) {
    pronta = false;
    inicioBomba = agora;
    ultimaAtivacao = segundos;
    ativacoes++;
    acionar(true);
  }
}

uint32_t restante(uint32_t agora, uint32_t inicio, uint32_t limite) {
  uint32_t decorrido = agora - inicio;
  if (decorrido >= limite) return 0;
  return (limite - decorrido + 999UL) / 1000UL;
}

// LCD opcional: sem timeout I2C disponivel, nao usamos o LCD para evitar
// que uma falha de barramento sem limite de espera paralise a automacao.
bool verificarLCD() {
#ifdef WIRE_HAS_TIMEOUT
  if (Wire.getWireTimeoutFlag()) {
    Wire.clearWireTimeoutFlag();
    lcdOK = false;
    Serial.println(F("ERRO I2C"));
  }
#endif
  return lcdOK;
}

void linha(byte n, const char *texto) {
  if (!lcdOK) return;
  char campo[17];
  snprintf(campo, sizeof(campo), "%-16.16s", texto);
  if (strcmp(cacheLCD[n], campo) == 0) return;
  lcd.setCursor(0, n);
  if (!verificarLCD()) return;
  // Verifica o timeout entre caracteres, sem insistir em um LCD com falha.
  for (byte i = 0; i < 16; ++i) {
    size_t escrito = lcd.write((uint8_t)campo[i]);
    if (!verificarLCD()) return;
    if (escrito != 1) {
      lcdOK = false;
      Serial.println(F("ERRO LCD"));
      return;
    }
  }
  memcpy(cacheLCD[n], campo, sizeof(campo));
}

void duracao(char *texto, uint32_t s) {
  if (s >= 86400UL) {
    snprintf(texto, 17, "%lud %02luh", (unsigned long)(s / 86400UL),
             (unsigned long)((s / 3600UL) % 24));
  } else {
    snprintf(texto, 17, "%02lu:%02lu:%02lu", (unsigned long)(s / 3600UL),
             (unsigned long)((s / 60UL) % 60), (unsigned long)(s % 60));
  }
}

// O bit pronta diferencia espera normal de espera de rearme.
byte estadoAtual(bool baixo) {
  return (baixo ? 1 : 0) | (bomba ? 2 : 0) | (erro ? 4 : 0) | (pronta ? 8 : 0);
}

void mostrarLCD(bool baixo, uint32_t agora, byte estado) {
  if (!lcdOK) return;
  if (estado != estadoLCD) {
    estadoLCD = estado;
    pagina = 0;
    inicioPagina = agora;
  } else if (agora - ultimoLCD < 100UL) {
    return;
  }
  ultimoLCD = agora;
  char texto[24];
  if (bomba) {
    linha(0, "Repondo agua...");
    snprintf(texto, sizeof(texto), "Restam: %02lus", (unsigned long)restante(agora, inicioBomba, tempoMaximo));
    linha(1, texto);
  } else if (!pronta) {
    if (baixo) {
      linha(0, erro ? "Modo protecao" : "Aguardando nivel");
      linha(1, "Nivel agua baixo");
    } else {
      linha(0, erro ? "Modo protecao" : "Nivel atingido!");
      snprintf(texto, sizeof(texto), "Rearme em: %02lus", (unsigned long)restante(agora, inicioNivel, tempoRearme));
      linha(1, texto);
    }
  } else if (baixo) {
    linha(0, "Nivel agua baixo");
    linha(1, "Confirmando...");
  } else {
    if (agora - inicioPagina >= tempoPagina) {
      pagina = (pagina + 1) % 3;
      inicioPagina = agora;
    }
    if (pagina == 0) {
      linha(0, "HORTA INTELIG.");
      if (ativacoes <= 99999999UL) snprintf(texto, sizeof(texto), "Ciclos: %lu", (unsigned long)ativacoes);
      else snprintf(texto, sizeof(texto), "Ciclos: %luM", (unsigned long)(ativacoes / 1000000UL));
      linha(1, texto);
    } else if (pagina == 1) {
      linha(0, "Em operacao");
      duracao(texto, segundos);
      linha(1, texto);
    } else {
      linha(0, "Ultimo ciclo");
      if (ativacoes == 0) linha(1, "Nenhum ainda");
      else {
        char tempo[17];
        duracao(tempo, segundos - ultimaAtivacao);
        snprintf(texto, sizeof(texto), "%.10s atras", tempo);
        linha(1, texto);
      }
    }
  }
}

// Preserva os campos da V4 e acrescenta a fase e o tempo restante.
void enviarSerial(bool baixo, uint32_t agora) {
  Serial.print(baixo ? F("NIVEL=BAIXO") : F("NIVEL=NORMAL"));
  Serial.print(bomba ? F("; BOMBA=LIGADA") : F("; BOMBA=DESLIGADA"));
  Serial.print(F("; ESTADO="));
  Serial.print(erro ? F("ERRO") : bomba ? F("REPONDO") : F("AGUARDANDO"));
  Serial.print(F("; ACIONAMENTOS=")); Serial.print((unsigned long)ativacoes);
  Serial.print(F("; TEMPO_LIGADO_S=")); Serial.print((unsigned long)segundos);
  Serial.print(F("; DESDE_ULTIMO_S="));
  if (ativacoes == 0) Serial.print(F("NA"));
  else Serial.print((unsigned long)(segundos - ultimaAtivacao));
  Serial.print(F("; FASE="));
  if (bomba) Serial.print(F("REPOSICAO"));
  else if (erro) Serial.print(baixo ? F("PROTECAO") : F("REARME_PROTECAO"));
  else if (!pronta) Serial.print(baixo ? F("AGUARDA_NIVEL") : F("REARME"));
  else Serial.print(baixo ? F("CONFIRMACAO") : F("NORMAL"));
  Serial.print(F("; RESTANTE_S="));
  if (bomba) Serial.print((unsigned long)restante(agora, inicioBomba, tempoMaximo));
  else if (!pronta && !baixo) Serial.print((unsigned long)restante(agora, inicioNivel, tempoRearme));
  else Serial.print(F("NA"));
  Serial.print(F("; LCD=")); Serial.println(lcdOK ? F("OK") : F("INDISPONIVEL"));
}

void setup() {
  acionar(false); // Precarrega a saida antes de torna-la OUTPUT.
  pinMode(rele, OUTPUT);
  pinMode(boia, INPUT_PULLUP);
  Serial.begin(9600);
#ifdef WIRE_HAS_TIMEOUT
  Wire.begin();
  Wire.setWireTimeout(5000UL, true); // microssegundos por operacao I2C.
  lcdOK = (lcd.begin(16, 2) == 0);
  verificarLCD();
  if (lcdOK) {
    lcd.backlight();
    verificarLCD();
  }
#endif
  if (!lcdOK) Serial.println(F("ERRO LCD"));
  anterior = nivelBaixo();
  inicioNivel = millis();
}

void loop() {
  uint32_t agora = millis();
  uint32_t passou = (agora - marcoSegundo) / 1000UL;
  segundos += passou;
  marcoSegundo += passou * 1000UL;
  bool baixo = nivelBaixo();
  controlar(agora, baixo);
  byte estado = estadoAtual(baixo);
  // O controle vem antes do LCD e da telemetria.
  mostrarLCD(baixo, agora, estado);
  // Releitura depois do LCD reduz a latencia de desligamento.
  agora = millis();
  baixo = nivelBaixo();
  controlar(agora, baixo);
  estado = estadoAtual(baixo);
  if (estado != ultimoEstado || agora - ultimoSerial >= 1000UL) {
    ultimoEstado = estado;
    ultimoSerial = agora;
    enviarSerial(baixo, agora);
  }
}
