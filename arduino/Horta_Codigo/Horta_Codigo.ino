const int pinoBobina = 13;
const int pinoSensor = A0;

int umidade;
int umidadeBruto;

bool bomba = false;

unsigned long leituras = 1;

void setup() {

  pinMode(pinoBobina, OUTPUT);

  Serial.begin(9600);
}

void loop() {

  
umidadeBruto = analogRead(pinoSensor);
umidade = map(umidadeBruto, 950, 300, 0, 100);
umidade = constrain(umidade, 0, 100);


  if (umidade < 70) {
    digitalWrite(pinoBobina, HIGH);
    Serial.print("Bomba = Ligada");
    bomba = true;
  }
  else if (umidade > 80) {
    digitalWrite(pinoBobina, LOW);
    Serial.print("Bomba = Desigada");
    bomba = false;
  }

  // Monitor Serial
  Serial.print("; UMIDADE = ");
  Serial.print(umidade);

  Serial.print("%; BRUTO = ");
  Serial.print(umidadeBruto);

  Serial.print("; LEITURAS = ");
  Serial.println(leituras);

  leituras++;

  delay(4000);
}