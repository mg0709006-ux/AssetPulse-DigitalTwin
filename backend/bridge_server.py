from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import math
from pathlib import Path
import threading
from urllib.parse import unquote, urlparse
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest

FEATURE_COLS = ["RPM", "Vib_RMS", "Vib_Kurtosis", "FFT_1X", "FFT_2X", "Temperature", "Current"]
STALE_AFTER_SEC = 10.0
MAX_BODY_BYTES = 1_048_576
BASE_DIR = Path(__file__).resolve().parent

STATE_LOCK = threading.Lock()
LATEST: dict[str, dict] = {}


def _parse_iso_utc(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        dt = datetime.fromisoformat(value)
    except ValueError:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


class MLEngine:
    def __init__(self, model_dir: Path = BASE_DIR):
        self.rf = None
        self.scaler = None
        self.label_map = {0: "Healthy", 1: "Unbalance", 2: "Misalignment", 3: "Overheating"}

        for attr, filename in (
            ("rf", "assetpulse_rf_model.pkl"),
            ("scaler", "assetpulse_scaler.pkl"),
            ("label_map", "assetpulse_label_map.pkl"),
        ):
            path = model_dir / filename
            if path.is_file():
                try:
                    loaded = joblib.load(path)
                    if attr == "label_map" and isinstance(loaded, dict):
                        self.label_map = {int(k): str(v) for k, v in loaded.items()}
                    else:
                        setattr(self, attr, loaded)
                except Exception:
                    setattr(self, attr, None if attr != "label_map" else self.label_map)

        ref = np.array([
            [1481.0, 0.14, 2.80, 0.05, 0.02, 42.5, 23.6],
            [1500.0, 0.12, 3.00, 0.05, 0.02, 35.0, 1.2],
            [1465.0, 0.16, 2.90, 0.06, 0.03, 45.0, 36.5],
        ])
        ref_scaled = self.scaler.transform(pd.DataFrame(ref, columns=FEATURE_COLS)) if self.scaler is not None else ref
        self.iso = IsolationForest(contamination=0.1, random_state=42).fit(ref_scaled)

    def _transform_features(self, x: np.ndarray) -> np.ndarray:
        if self.scaler is not None:
            df = pd.DataFrame(x, columns=FEATURE_COLS)
            return self.scaler.transform(df)
        return x

    def score(self, p: dict) -> dict:
        rpm = float(p.get("rpm", 0.0))
        vib_rms = float(p.get("vib_rms", 0.0))
        vib_kurtosis = float(p.get("vib_kurtosis", 3.0))
        fft_1x = float(p.get("fft_1x", 0.0))
        fft_2x = float(p.get("fft_2x", 0.0))
        temp = float(p.get("temperature", 0.0))
        current = float(p.get("current", 0.0))

        x = np.array([[rpm, vib_rms, vib_kurtosis, fft_1x, fft_2x, temp, current]], dtype=float)
        x_scaled = self._transform_features(x)
        anomaly = bool(self.iso.predict(x_scaled)[0] == -1)

        if self.rf is not None and self.scaler is not None:
            probs = self.rf.predict_proba(x_scaled)[0]
            top_idx = int(np.argmax(probs))
            top_prob = float(probs[top_idx])
            raw_label = self.label_map.get(top_idx, "Unknown")
            ml_label = "Uncertain / Insufficient Evidence" if top_prob < 0.65 else raw_label
            confidence_note = f"Model output ({top_prob * 100:.1f}% uncalibrated)"
        else:
            raw_label = "Rule-Fallback"
            ml_label = "ML artifacts not loaded (rule/anomaly fallback)"
            confidence_note = "Not validated"

        hz = max(rpm / 60.0, 1.0)
        vel_mms = (vib_rms * 9806.65) / (2.0 * math.pi * hz)

        risk = 0.0
        if vel_mms >= 4.5 or temp >= 85.0:
            risk += 55.0
        elif vel_mms >= 2.3 or temp >= 73.0:
            risk += 25.0
        if raw_label not in ("Healthy", "Rule-Fallback", "Unknown"):
            risk += 20.0
        if anomaly:
            risk += 20.0
        risk = min(100.0, round(risk, 1))

        alert_level = "CRITICAL" if risk >= 75 else ("WARNING" if risk >= 35 else "NORMAL")
        action = (
            "Stop asset and inspect bearings/alignment/cooling immediately." if alert_level == "CRITICAL"
            else ("Schedule targeted inspection and verify sensor mounting." if alert_level == "WARNING"
                  else "Continue routine condition-monitoring route.")
        )

        return {
            "vib_velocity_mms": round(vel_mms, 2),
            "anomaly_detected": anomaly,
            "ml_classification": ml_label,
            "confidence_note": confidence_note,
            "failure_risk_pct": risk,
            "alert_level": alert_level,
            "recommended_action": action,
        }


ENGINE = MLEngine()


class BridgeHandler(BaseHTTPRequestHandler):
    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send_json(200, {"ok": True})

    def do_GET(self):
        path = urlparse(self.path).path
        prefix = "/api/telemetry/"
        if path.startswith(prefix):
            asset_id = unquote(path[len(prefix):]).strip("/")
            if not asset_id:
                self._send_json(400, {"error": "Missing asset_id"})
                return
            with STATE_LOCK:
                rec = LATEST.get(asset_id)
            if not rec:
                self._send_json(200, {"connected": False, "status": "Hardware Disconnected", "asset_id": asset_id})
                return
            received_dt = _parse_iso_utc(rec.get("received_at"))
            age = (datetime.now(timezone.utc) - received_dt).total_seconds() if received_dt else STALE_AFTER_SEC + 1
            connected = age <= STALE_AFTER_SEC
            self._send_json(200, {
                "connected": connected,
                "status": "Hardware Connected" if connected else "Hardware Disconnected",
                "age_sec": round(max(age, 0.0), 1),
                "data": rec,
            })
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        path = urlparse(self.path).path
        if path != "/api/telemetry":
            self._send_json(404, {"error": "Not found"})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._send_json(400, {"error": "Invalid Content-Length"})
            return

        if length <= 0 or length > MAX_BODY_BYTES:
            self._send_json(400, {"error": "Invalid payload size"})
            return

        try:
            raw = self.rfile.read(length).decode("utf-8")
            payload = json.loads(raw)
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._send_json(400, {"error": "Invalid JSON payload"})
            return

        if not isinstance(payload, dict):
            self._send_json(400, {"error": "Payload must be a JSON object"})
            return

        asset_id = str(payload.get("asset_id") or "EQ-PUMP-104").strip()
        now = datetime.now(timezone.utc)
        try:
            scoring = ENGINE.score(payload)
        except (TypeError, ValueError) as exc:
            self._send_json(400, {"error": f"Invalid numeric field: {exc}"})
            return

        record = {
            **payload,
            "asset_id": asset_id,
            "timestamp": payload.get("timestamp") or now.isoformat(),
            "received_at": now.isoformat(),
            **scoring,
        }
        with STATE_LOCK:
            LATEST[asset_id] = record

        self._send_json(200, {"ok": True, "asset_id": asset_id, "alert_level": scoring["alert_level"]})

    def log_message(self, fmt, *args):
        return


if __name__ == "__main__":
    server = ThreadingHTTPServer(("0.0.0.0", 8000), BridgeHandler)
    print("AssetPulse bridge running on http://0.0.0.0:8000")
    server.serve_forever()