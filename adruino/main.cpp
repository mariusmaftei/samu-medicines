#include <Adafruit_GFX.h>
#include <Adafruit_ST7735.h>
#include <SPI.h>
#include <Arduino.h>

#define TFT_CS   10
#define TFT_DC    9
#define TFT_RST   8

#define SPK_PIN     3
#define LED_GREEN   4
#define LED_YELLOW  5
#define LED_RED     6

Adafruit_ST7735 tft = Adafruit_ST7735(TFT_CS, TFT_DC, TFT_RST);

int screenW, screenH;
int baseLineY;

int x     = 0;
int prevX = 0;
int prevY = 0;

const int cycleLen = 50;
bool rPeakActive = false;

// ------------------------------
//  LED HELPERS
// ------------------------------
void allLedsOff() {
  digitalWrite(LED_GREEN, LOW);
  digitalWrite(LED_YELLOW, LOW);
  digitalWrite(LED_RED, LOW);
}

void flashFeedback(int pin, int toneHz, int times, int onMs, int offMs) {
  allLedsOff();
  for (int i = 0; i < times; i++) {
    digitalWrite(pin, HIGH);
    tone(SPK_PIN, toneHz);
    delay(onMs);
    noTone(SPK_PIN);
    digitalWrite(pin, LOW);
    delay(offMs);
  }
  allLedsOff();
}

// ------------------------------
//  SERIAL CONTROL
// ------------------------------
String serialBuf;

void handleCommand(const String &cmdRaw) {
  String cmd = cmdRaw;
  cmd.trim();
  cmd.toUpperCase();

  // Debug: echo received command
  Serial.print("CMD: ");
  Serial.println(cmd);

  // stop any previous tone
  noTone(SPK_PIN);

  if (cmd == "SCAN_OK") {
    // success: yellow LED + higher tone buzzer 4x
    flashFeedback(LED_YELLOW, 1200, 4, 120, 120);
  } else if (cmd == "SCAN_WARN") {
    // warning: green flashes + buzzer 4x (for partial scans)
    flashFeedback(LED_GREEN, 900, 4, 100, 100);
  } else if (cmd == "SCAN_ERR") {
    // error: red LED + lower tone buzzer 4x
    flashFeedback(LED_RED, 400, 4, 150, 150);
  } else if (cmd == "TEST") {
    // Test all LEDs and buzzer
    flashFeedback(LED_GREEN, 800, 2, 200, 200);
    delay(300);
    flashFeedback(LED_YELLOW, 800, 2, 200, 200);
    delay(300);
    flashFeedback(LED_RED, 800, 2, 200, 200);
  } else if (cmd == "ALL_OFF") {
    noTone(SPK_PIN);
    allLedsOff();
  } else if (cmd == "BUZZ") {
    tone(SPK_PIN, 1000, 80);
    delay(80);
    noTone(SPK_PIN);
  } else {
    // Unknown commands: ensure quiet/off
    Serial.print("UNKNOWN: ");
    Serial.println(cmd);
    noTone(SPK_PIN);
    allLedsOff();
  }
}

void handleSerial() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\n' || c == '\r') {
      if (serialBuf.length() > 0) {
        handleCommand(serialBuf);
        serialBuf = "";
      }
    } else {
      serialBuf += c;
    }
  }
}

// ------------------------------
//  FUNCTIA DE EKG
// ------------------------------
int ekgWave(int pos) {
  int p = pos % cycleLen;
  int y = baseLineY;

  if (p < 5) y = baseLineY;
  else if (p < 7) y = baseLineY - 2;
  else if (p < 9) y = baseLineY - 3;
  else if (p < 11) y = baseLineY - 1;
  else if (p < 13) y = baseLineY;
  else if (p < 15) y = baseLineY + 6;
  else if (p < 19) y = baseLineY - 26;
  else if (p < 22) y = baseLineY + 16;
  else if (p < 25) y = baseLineY + 10;
  else if (p < 27) y = baseLineY + 3;
  else if (p < 29) y = baseLineY - 1;
  else if (p < 31) y = baseLineY - 5;
  else if (p < 35) y = baseLineY - 9;
  else if (p < 39) y = baseLineY - 4;
  else y = baseLineY;

  return y;
}

// ------------------------------
//  SETUP for EKG + hardware init
// ------------------------------
void setup_EKG() {

  tft.initR(INITR_BLACKTAB);
  // tft.initR(INITR_GREENTAB);  // daca asta iti umple ecranul complet

  tft.setRotation(1);

  screenW = tft.width();
  screenH = tft.height();

  baseLineY = screenH / 2 + 5;

  tft.fillScreen(ST77XX_BLACK);

  x     = 1;
  prevX = 0;
  prevY = baseLineY;

  pinMode(SPK_PIN, OUTPUT);
  noTone(SPK_PIN);

  pinMode(LED_GREEN, OUTPUT);
  pinMode(LED_YELLOW, OUTPUT);
  pinMode(LED_RED, OUTPUT);

  allLedsOff();
}

// ------------------------------
//  LOOP pentru modul EKG
// ------------------------------
void loop_EKG() {

  int y = ekgWave(x);
  int p = x % cycleLen;

  // traseu EKG
  tft.drawLine(prevX, prevY, x, y, ST77XX_GREEN);

  // -------------------------
  //     SYNCHRONIZATION (EKG phases)
  // -------------------------

  // LEDs stay off unless triggered by serial commands
  // EKG no longer drives the buzzer; keep baseline only
  rPeakActive = (p >= 16 && p <= 18);

  // -------------------------

  prevX = x;
  prevY = y;

  x++;
  if (x >= screenW) {
    tft.fillScreen(ST77XX_BLACK);
    x     = 1;
    prevX = 0;
    prevY = baseLineY;
  }

  delay(20);
}

// ------------------------------
//  ARDUINO ENTRY POINTS
// ------------------------------
void setup() {
  Serial.begin(115200);
  
  // Initialize LED pins early for startup test
  pinMode(LED_GREEN, OUTPUT);
  pinMode(LED_YELLOW, OUTPUT);
  pinMode(LED_RED, OUTPUT);
  pinMode(SPK_PIN, OUTPUT);
  
  // Startup LED test - verify wiring
  allLedsOff();
  delay(500);
  
  digitalWrite(LED_GREEN, HIGH);
  tone(SPK_PIN, 800, 100);
  delay(300);
  digitalWrite(LED_GREEN, LOW);
  
  digitalWrite(LED_YELLOW, HIGH);
  tone(SPK_PIN, 1000, 100);
  delay(300);
  digitalWrite(LED_YELLOW, LOW);
  
  digitalWrite(LED_RED, HIGH);
  tone(SPK_PIN, 1200, 100);
  delay(300);
  digitalWrite(LED_RED, LOW);
  
  allLedsOff();
  noTone(SPK_PIN);
  
  Serial.println("Arduino ready - waiting for commands");
  
  setup_EKG();
}

void loop() {
  handleSerial();
  loop_EKG();
}
