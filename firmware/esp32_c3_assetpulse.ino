#include <WiFi.h>
#include <HTTPClient.h>

// Wokwi default Wi-Fi
const char* ssid = "Wokwi-GUEST";
const char* password = "";

// Local bridge server URL (Wokwi-la irundhu localhost hit aagadhu, so ngrok/tunnel URL inga podanum)
const char* serverUrl = "http://localhost:8000/api/telemetry";

unsigned long lastSend = 0;
const unsigned long intervalMs = 2000; // 2 seconds-ku oru thadava data anuppum
float opHours = 124.5;

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, password);
  Serial.print("Connecting to Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWi-Fi Connected!");
}

void loop() {
  if (millis() - lastSend >= intervalMs) {
    lastSend = millis();
    opHours += 0.01;

    // Sample sensor values (real sensor connect pannum bodhu idha maathikkalaam)
    float rpm = 1480 + random(-10, 11);
    float vib_rms = 0.14 + (random(-2, 3) / 100.0);
    float temp = 43.2 + (random(-5, 6) / 10.0);
    float current = 23.8 + (random(-4, 5) / 10.0);

    if (WiFi.status() == WL_CONNECTED) {
      HTTPClient http;
      http.begin(serverUrl);
      http.addHeader("Content-Type", "application/json");

      String payload = "{";
      payload += "\"asset_id\":\"EQ-PUMP-104\",";
      payload += "\"source\":\"wokwi-esp32c3\",";
      payload += "\"operating_hours\":" + String(opHours, 2) + ",";
      payload += "\"rpm\":" + String(rpm, 0) + ",";
      payload += "\"vib_rms\":" + String(vib_rms, 2) + ",";
      payload += "\"vib_kurtosis\":2.9,";
      payload += "\"fft_1x\":0.06,";
      payload += "\"fft_2x\":0.02,";
      payload += "\"temperature\":" + String(temp, 1) + ",";
      payload += "\"current\":" + String(current, 1);
      payload += "}";

      int httpCode = http.POST(payload);
      Serial.print("POST status: ");
      Serial.println(httpCode);
      http.end();
    }
  }
}