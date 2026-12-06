import json
import math
import os
import random
import threading
import time
from collections import deque
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Deque, Dict, List, Literal, Optional

import requests
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

FARMOS_URL = os.getenv("FARMOS_URL", "http://farmos").rstrip("/")
ADMIN_USER = os.getenv("FARMOS_ADMIN_USER", "admin")
ADMIN_PASS = os.getenv("FARMOS_ADMIN_PASS", "admin123")
STATE_FILE = os.getenv("STATE_FILE", "/data/sensors.json")
INTERVAL_SECONDS = max(5, int(os.getenv("IOT_INTERVAL_SECONDS", "15")))
ScenarioType = Literal["normal", "drought", "heatwave", "heavy_rain"]

SCENARIO_BIAS: Dict[ScenarioType, Dict[str, float]] = {
    "normal": {"temperature": 0.0, "soil_moisture": 0.0, "air_humidity": 0.0},
    "drought": {"temperature": 4.0, "soil_moisture": -28.0, "air_humidity": -18.0},
    "heatwave": {"temperature": 11.5, "soil_moisture": -16.0, "air_humidity": -14.0},
    "heavy_rain": {"temperature": -5.0, "soil_moisture": 24.0, "air_humidity": 22.0},
}
DEFAULT_BASES = {"temperature": 23.0, "soil_moisture": 64.0, "air_humidity": 70.0}
ALERT_RULES = [
    ("soil_moisture", lambda v: v < 40.0, lambda v: "critical" if v < 30.0 else "warning", "%", "dry", "Độ ẩm đất thấp, cần kích hoạt tưới nhỏ giọt"),
    ("soil_moisture", lambda v: v > 85.0, lambda _: "warning", "%", "wet", "Độ ẩm đất quá cao, kiểm tra thoát nước tránh úng rễ"),
    ("temperature", lambda v: v > 32.0, lambda _: "critical", "°C", "hot", "Nhiệt độ nhà kính cao, cần bật quạt thông gió / kéo lưới che"),
    ("temperature", lambda v: v < 14.0, lambda _: "warning", "°C", "cold", "Nhiệt độ thấp, cần đóng rèm giữ ấm nhà kính"),
    ("air_humidity", lambda v: v > 88.0, lambda _: "warning", "%", "humid", "Độ ẩm không khí cao, đề phòng nấm bệnh phấn trắng"),
]


class ScenarioRequest(BaseModel):
    scenario: ScenarioType


class SimulatorState:
    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.running = True
        self.scenario: ScenarioType = "normal"
        self.sensors: List[Dict[str, Any]] = []
        self.history: Dict[str, Deque[Dict[str, Any]]] = {}
        self.latest: Dict[str, Dict[str, Any]] = {}
        self.alerts: List[Dict[str, Any]] = []
        self.last_push_at: Optional[int] = None
        self.total_pushed = 0
        self.last_error: Optional[str] = None
        self.loaded_from_file = False
        self.session = requests.Session()
        self.session.auth = (ADMIN_USER, ADMIN_PASS)
        self.push_session = requests.Session()
        self.stop_event = threading.Event()


state = SimulatorState()


def infer_metric(name: str) -> Dict[str, str]:
    low = name.lower()
    if "nhiệt" in low or "temp" in low:
        return {"metric": "temperature", "label": "Nhiệt độ", "unit": "°C"}
    if "ẩm đất" in low or "soil" in low:
        return {"metric": "soil_moisture", "label": "Độ ẩm đất", "unit": "%"}
    return {"metric": "air_humidity", "label": "Độ ẩm không khí", "unit": "%"}


def load_sensors_from_farmos() -> List[Dict[str, Any]]:
    try:
        r = state.session.get(f"{FARMOS_URL}/api/asset/sensor", params={"include": "data_stream"},
                              headers={"Accept": "application/vnd.api+json"}, timeout=10)
        if r.status_code != 200:
            return []
        body = r.json()
        inc = {x["id"]: x for x in body.get("included", []) if x.get("type", "").startswith("data_stream--")}
        out = []
        for a in body.get("data", []):
            streams = []
            for ref in a.get("relationships", {}).get("data_stream", {}).get("data", []):
                if st := inc.get(ref["id"]):
                    attrs = st.get("attributes", {})
                    meta = infer_metric(attrs.get("name", ""))
                    streams.append({"stream_id": st["id"], "name": attrs.get("name", meta["label"]), **meta,
                                    "private_key": attrs.get("private_key", ""), "base_value": DEFAULT_BASES[meta["metric"]]})
            if streams:
                name = a.get("attributes", {}).get("name", "Cảm biến")
                out.append({"sensor_id": a["id"], "sensor_name": name, "plot_id": "", "plot_name": name, "streams": streams})
        return out
    except Exception:
        return []


def ensure_sensors_loaded() -> bool:
    with state.lock:
        if state.sensors and state.loaded_from_file:
            return True
    p = Path(STATE_FILE)
    file_sensors = json.loads(p.read_text(encoding="utf-8")).get("sensors", []) if p.exists() else []
    sensors = file_sensors or ([] if state.sensors else load_sensors_from_farmos())
    if not sensors:
        return bool(state.sensors)
    with state.lock:
        state.sensors = sensors
        state.loaded_from_file = bool(file_sensors)
        for s in sensors:
            for st in s.get("streams", []):
                state.history.setdefault(st["stream_id"], deque(maxlen=60))
    return True


def evaluate_alerts(latest_map: Dict[str, Dict[str, Any]]) -> List[Dict[str, Any]]:
    alerts = []
    for item in latest_map.values():
        for metric, pred, sev_fn, unit, tag, msg in ALERT_RULES:
            if item["metric"] == metric and pred(item["value"]):
                alerts.append({
                    "id": f"alert-{item['stream_id']}-{tag}", "severity": sev_fn(item["value"]),
                    "metric": metric, "plot_name": item["plot_name"], "sensor_name": item["sensor_name"],
                    "value": item["value"], "unit": unit, "message": msg, "timestamp": item["timestamp"],
                })
    return alerts


def generate_value(metric: str, base: float, scenario: ScenarioType, ts: int) -> float:
    diurnal = math.sin((ts % 86400) / 86400 * 2 * math.pi)
    bias = SCENARIO_BIAS[scenario][metric]
    if metric == "temperature":
        return round(max(5.0, min(45.0, base + bias + diurnal * 2.4 + random.uniform(-0.7, 0.7))), 2)
    return round(max(10.0, min(99.0, base + bias - diurnal * 2.0 + random.uniform(-1.5, 1.5))), 2)


def push_cycle() -> int:
    if not ensure_sensors_loaded():
        return 0
    now_ts, pushed, errors = int(time.time()), 0, []
    with state.lock:
        sensors_snap, scenario = list(state.sensors), state.scenario

    for sensor in sensors_snap:
        for st in sensor.get("streams", []):
            sid, metric = st["stream_id"], st["metric"]
            val = generate_value(metric, float(st.get("base_value", DEFAULT_BASES[metric])), scenario, now_ts)
            sname = st.get("name") or metric
            try:
                r = state.push_session.post(
                    f"{FARMOS_URL}/api/data_stream/{sid}/data",
                    params={"private_key": st["private_key"]} if st.get("private_key") else None,
                    json={"timestamp": now_ts, sname: val}, timeout=8,
                )
                if r.status_code in (200, 201, 204):
                    pushed += 1
                else:
                    errors.append(f"{sid}: HTTP {r.status_code}")
            except requests.RequestException as exc:
                errors.append(f"{sid}: {exc}")

            with state.lock:
                state.history.setdefault(sid, deque(maxlen=60)).append({"timestamp": now_ts, "value": val})
                state.latest[sid] = {
                    "stream_id": sid, "sensor_id": sensor["sensor_id"], "sensor_name": sensor["sensor_name"],
                    "plot_id": sensor.get("plot_id", ""), "plot_name": sensor.get("plot_name", ""),
                    "metric": metric, "label": st.get("label", metric), "unit": st.get("unit", ""),
                    "timestamp": now_ts, "value": val,
                }
    with state.lock:
        state.last_push_at = now_ts
        state.total_pushed += pushed
        state.alerts = evaluate_alerts(state.latest)
        state.last_error = "; ".join(errors[:3]) if errors else None
    return pushed


def worker_loop() -> None:
    time.sleep(4)
    while not state.stop_event.is_set():
        if state.running:
            push_cycle()
        state.stop_event.wait(INTERVAL_SECONDS)


@asynccontextmanager
async def lifespan(_: FastAPI):
    threading.Thread(target=worker_loop, daemon=True).start()
    yield
    state.stop_event.set()


app = FastAPI(title="AgriOS VN IoT Simulator", version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


@app.get("/health")
def health() -> Dict[str, Any]:
    return {"status": "ok", "farmos_url": FARMOS_URL}


@app.get("/status")
def get_status() -> Dict[str, Any]:
    ensure_sensors_loaded()
    with state.lock:
        return {
            "running": state.running, "scenario": state.scenario, "interval_seconds": INTERVAL_SECONDS,
            "sensor_count": len(state.sensors), "stream_count": sum(len(s.get("streams", [])) for s in state.sensors),
            "last_push_at": state.last_push_at, "total_pushed": state.total_pushed, "last_error": state.last_error,
        }


@app.get("/readings")
def get_readings() -> Dict[str, Any]:
    ensure_sensors_loaded()
    with state.lock:
        sensors_out = [{
            "sensor_id": s["sensor_id"], "sensor_name": s["sensor_name"],
            "plot_id": s.get("plot_id", ""), "plot_name": s.get("plot_name", ""),
            "streams": [{
                "stream_id": st["stream_id"], "name": st.get("name", ""), "metric": st["metric"],
                "label": st.get("label", ""), "unit": st.get("unit", ""),
                "latest_value": (state.latest.get(st["stream_id"]) or {}).get("value"),
                "latest_timestamp": (state.latest.get(st["stream_id"]) or {}).get("timestamp"),
                "points": list(state.history.get(st["stream_id"], [])),
            } for st in s.get("streams", [])],
        } for s in state.sensors]
        return {"scenario": state.scenario, "running": state.running, "sensors": sensors_out}


@app.get("/alerts")
def get_alerts() -> Dict[str, Any]:
    with state.lock:
        return {"scenario": state.scenario, "count": len(state.alerts), "alerts": list(state.alerts)}


@app.post("/scenario")
def set_scenario(body: ScenarioRequest) -> Dict[str, Any]:
    with state.lock:
        state.scenario = body.scenario
    return {"scenario": body.scenario, "pushed": push_cycle()}


@app.post("/toggle")
def toggle_running() -> Dict[str, Any]:
    with state.lock:
        state.running = not state.running
        return {"running": state.running}


@app.post("/push-now")
def push_now() -> Dict[str, Any]:
    pushed = push_cycle()
    with state.lock:
        return {"pushed": pushed, "last_push_at": state.last_push_at, "alerts": list(state.alerts)}
