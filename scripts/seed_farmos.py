import json
import math
import os
import random
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import requests

FARMOS_URL = os.getenv("FARMOS_URL", "http://farmos").rstrip("/")
ADMIN_USER = os.getenv("FARMOS_ADMIN_USER", "admin")
ADMIN_PASS = os.getenv("FARMOS_ADMIN_PASS", "admin123")
STATE_FILE = os.getenv("STATE_FILE", "/data/sensors.json")

session = requests.Session()
session.auth = (ADMIN_USER, ADMIN_PASS)
session.headers.update({"Content-Type": "application/vnd.api+json", "Accept": "application/vnd.api+json"})
push_session = requests.Session()

PLOTS = [
    ("Nhà kính A1 - Rau thủy canh", "bed", "Nhà kính màng PE công nghệ cao, tưới nhỏ giọt tự động.",
     "POLYGON ((108.4568 11.9412, 108.4578 11.9412, 108.4578 11.9405, 108.4568 11.9405, 108.4568 11.9412))"),
    ("Nhà kính A2 - Cà chua bi Nova", "bed", "Giá thể xơ dừa sạch, điều khiển quạt theo cảm biến.",
     "POLYGON ((108.4580 11.9412, 108.4591 11.9412, 108.4591 11.9405, 108.4580 11.9405, 108.4580 11.9412))"),
    ("Lô B1 - Dâu tây hữu cơ", "field", "Canh tác chuẩn VietGAP, luống phủ màng chống cỏ.",
     "POLYGON ((108.4568 11.9402, 108.4581 11.9402, 108.4581 11.9393, 108.4568 11.9393, 108.4568 11.9402))"),
    ("Lô B2 - Dưa lưới Ichiba", "field", "Khu vực thoáng nắng Đông Nam, phù hợp giai đoạn tạo ngọt.",
     "POLYGON ((108.4583 11.9402, 108.4596 11.9402, 108.4596 11.9393, 108.4583 11.9393, 108.4583 11.9402))"),
]
PLANT_TYPES = [
    ("Xà lách Lolo xanh", "Giống thủy canh ngắn ngày 35-40 ngày, ưa mát 18-24°C."),
    ("Cà chua bi Nova", "Giống ghép năng suất cao, thu hoạch nhiều lứa."),
    ("Dâu tây Nhật Hana", "Quả đỏ tươi, ngọt thanh, yêu cầu độ ẩm đất 60-75%."),
    ("Dưa lưới Ichiba", "Ruột cam giòn ngọt, cần ánh sáng tốt và kiểm soát ẩm."),
]
CROPS = [
    ("Vụ Xà lách Lolo xanh - Đợt 04/2026", "Xà lách Lolo xanh", 0, -480, "Ươm 1.200 cây con, chuyển giàn thủy canh NFT."),
    ("Vụ Cà chua bi Nova - Nhà kính A2", "Cà chua bi Nova", 1, -720, "Trồng 450 gốc 40x60cm, bấm ngọn 2 thân."),
    ("Vụ Dâu tây Nhật Hana - Lô B1", "Dâu tây Nhật Hana", 2, -960, "800 gốc cấy mô sạch bệnh, đang đậu quả rộ."),
    ("Vụ Dưa lưới Ichiba - Lô B2", "Dưa lưới Ichiba", 3, -600, "360 dây dưa lưới, thụ phấn bổ sung bằng ong mật."),
]
LOGS = [
    ("input", "Tưới dinh dưỡng thủy canh EC 1.6 mS/cm", "done", -72, 0, 0, (120.0, "lít"), "Bổ sung Hydro-Greens A+B, pH 6.0."),
    ("harvest", "Thu hoạch đợt 1 Xà lách Lolo xanh", "done", -24, 0, 0, (86.5, "kg"), "Đạt chuẩn VietGAP, đóng gói giao siêu thị."),
    ("harvest", "Thu hoạch Cà chua bi Nova lứa 2", "done", -18, 1, 1, (142.0, "kg"), "Quả chín đỏ đồng đều, Brix 8.4."),
    ("observation", "Kiểm tra sâu bệnh và độ Brix Dâu tây", "done", -10, 2, 2, None, "Chưa thấy nhện đỏ; đậu quả 92%."),
    ("harvest", "Thu hái Dâu tây Nhật Hana phiên sáng", "done", -6, 2, 2, (54.2, "kg"), "Phân loại loại 1 (38kg) và loại 2 (16.2kg)."),
    ("input", "Bón phân Kali sunfat tạo ngọt Dưa lưới", "pending", 14, 3, 3, (18.0, "kg"), "Tưới gốc 7h sáng tăng độ ngọt."),
    ("activity", "Tỉa lá già và kiểm tra dây leo Cà chua bi", "pending", 24, 1, 1, None, "Cắt tỉa lá gốc dưới chùm quả."),
    ("harvest", "Kế hoạch thu hoạch Dưa lưới Ichiba đợt 1", "pending", 72, 3, 3, (220.0, "kg"), "Kiểm tra vân lưới trước khi cắt."),
]
SENSORS = [
    (0, "Cảm biến Nhà kính A1", "agrios_a1", {"temperature": 22.0, "soil_moisture": 68.0, "air_humidity": 72.0}),
    (1, "Cảm biến Nhà kính A2", "agrios_a2", {"temperature": 25.0, "soil_moisture": 62.0, "air_humidity": 68.0}),
    (2, "Cảm biến Lô B1 - Dâu tây", "agrios_b1", {"temperature": 20.5, "soil_moisture": 66.0, "air_humidity": 74.0}),
    (3, "Cảm biến Lô B2 - Dưa lưới", "agrios_b2", {"temperature": 26.5, "soil_moisture": 58.0, "air_humidity": 65.0}),
]
METRICS = [("temperature", "Nhiệt độ", "°C"), ("soil_moisture", "Độ ẩm đất", "%"), ("air_humidity", "Độ ẩm không khí", "%")]


def iso_offset(hours: float) -> str:
    return (datetime.now(timezone.utc) + timedelta(hours=hours)).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def wait_for_farmos() -> None:
    for i in range(1, 61):
        try:
            if session.get(f"{FARMOS_URL}/api/asset/land", timeout=10).status_code == 200:
                print(f"[Seeder] farmOS ready (attempt {i}).")
                return
        except requests.RequestException:
            pass
        time.sleep(5)
    raise RuntimeError("farmOS JSON:API timeout")


def find_by_name(endpoint: str, name: str) -> Optional[Dict[str, Any]]:
    r = session.get(f"{FARMOS_URL}/api/{endpoint}", params={"filter[name]": name}, timeout=15)
    if r.status_code != 200:
        return None
    return next((x for x in r.json().get("data", []) if x.get("attributes", {}).get("name") == name), None)


def find_or_create(endpoint: str, name: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    existing = find_by_name(endpoint, name)
    if existing:
        return existing
    r = session.post(f"{FARMOS_URL}/api/{endpoint}", json=payload, timeout=20)
    if r.status_code not in (200, 201):
        raise RuntimeError(f"POST {endpoint} '{name}' failed: {r.status_code} {r.text}")
    print(f"[Seeder] Created {endpoint}: {name}")
    return r.json()["data"]


def create_qty(val: float, unit_id: str, label: str) -> Optional[str]:
    r = session.post(f"{FARMOS_URL}/api/quantity/standard", json={
        "data": {
            "type": "quantity--standard",
            "attributes": {"value": {"decimal": str(val)}, "measure": "weight" if label == "kg" else "count", "label": label},
            "relationships": {"units": {"data": {"type": "taxonomy_term--unit", "id": unit_id}}},
        }
    }, timeout=15)
    return r.json()["data"]["id"] if r.status_code in (200, 201) else None


def main() -> None:
    wait_for_farmos()
    plots = [
        find_or_create("asset/land", name, {
            "data": {"type": "asset--land", "attributes": {
                "name": name, "status": "active", "land_type": ltype, "is_fixed": True, "is_location": True,
                "intrinsic_geometry": {"value": wkt}, "notes": {"value": notes, "format": "default"},
            }}
        }) for name, ltype, notes, wkt in PLOTS
    ]
    ptypes = {
        name: find_or_create("taxonomy_term/plant_type", name, {
            "data": {"type": "taxonomy_term--plant_type", "attributes": {"name": name, "description": {"value": desc, "format": "default"}}}
        }) for name, desc in PLANT_TYPES
    }
    units = {
        u: find_or_create("taxonomy_term/unit", u, {"data": {"type": "taxonomy_term--unit", "attributes": {"name": u}}})
        for u in ("kg", "lít", "cây")
    }
    plants = []
    for cname, pt_name, p_idx, seed_h, notes in CROPS:
        pl = find_or_create("asset/plant", cname, {
            "data": {"type": "asset--plant", "attributes": {"name": cname, "status": "active", "notes": {"value": notes, "format": "default"}},
                     "relationships": {"plant_type": {"data": [{"type": "taxonomy_term--plant_type", "id": ptypes[pt_name]["id"]}]}}}
        })
        plants.append(pl)
        find_or_create("log/seeding", f"Xuống giống: {cname}", {
            "data": {"type": "log--seeding", "attributes": {
                "name": f"Xuống giống: {cname}", "status": "done", "timestamp": iso_offset(seed_h),
                "is_movement": True, "notes": {"value": notes, "format": "default"},
            }, "relationships": {
                "asset": {"data": [{"type": "asset--plant", "id": pl["id"]}]},
                "location": {"data": [{"type": "asset--land", "id": plots[p_idx]["id"]}]},
            }}
        })
    for bundle, name, status, hrs, p_idx, pl_idx, qty, notes in LOGS:
        if find_by_name(f"log/{bundle}", name):
            continue
        rels: Dict[str, Any] = {
            "asset": {"data": [{"type": "asset--plant", "id": plants[pl_idx]["id"]}]},
            "location": {"data": [{"type": "asset--land", "id": plots[p_idx]["id"]}]},
        }
        if qty and (qid := create_qty(qty[0], units[qty[1]]["id"], qty[1])):
            rels["quantity"] = {"data": [{"type": "quantity--standard", "id": qid}]}
        find_or_create(f"log/{bundle}", name, {
            "data": {"type": f"log--{bundle}", "attributes": {
                "name": name, "status": status, "timestamp": iso_offset(hrs), "notes": {"value": notes, "format": "default"},
            }, "relationships": rels}
        })

    configs: List[Dict[str, Any]] = []
    now_ts = int(time.time())
    for p_idx, sname, prefix, bases in SENSORS:
        plot = plots[p_idx]
        streams, srels = [], []
        for mkey, mlabel, unit in METRICS:
            st_name, key = f"{sname} - {mlabel}", f"{prefix}_{mkey}_key"
            st = find_or_create("data_stream/basic", st_name, {
                "data": {"type": "data_stream--basic", "attributes": {"name": st_name, "public": True, "private_key": key}}
            })
            actual_key = st.get("attributes", {}).get("private_key") or key
            srels.append({"type": "data_stream--basic", "id": st["id"]})
            for step in range(12, 0, -1):
                val = round(bases[mkey] + math.sin(step * 0.5) * (1.8 if mkey == "temperature" else 3.2) + random.uniform(-0.6, 0.6), 2)
                r = push_session.post(f"{FARMOS_URL}/api/data_stream/{st['id']}/data", params={"private_key": actual_key},
                                      json={"timestamp": now_ts - step * 1800, st_name: val}, timeout=10)
                if r.status_code not in (200, 201, 204):
                    break
            streams.append({"stream_id": st["id"], "name": st_name, "metric": mkey, "label": mlabel,
                            "unit": unit, "private_key": actual_key, "base_value": bases[mkey]})
        sensor = find_or_create("asset/sensor", sname, {
            "data": {"type": "asset--sensor", "attributes": {"name": sname, "status": "active"}, "relationships": {"data_stream": {"data": srels}}}
        })
        find_or_create("log/activity", f"Lắp đặt trạm {sname}", {
            "data": {"type": "log--activity", "attributes": {"name": f"Lắp đặt trạm {sname}", "status": "done", "timestamp": iso_offset(-1000), "is_movement": True},
                     "relationships": {"asset": {"data": [{"type": "asset--sensor", "id": sensor["id"]}]}, "location": {"data": [{"type": "asset--land", "id": plot["id"]}]}}}
        })
        configs.append({"sensor_id": sensor["id"], "sensor_name": sname, "plot_id": plot["id"], "plot_name": plot["attributes"]["name"], "streams": streams})

    out = Path(STATE_FILE)
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(".tmp")
    tmp.write_text(json.dumps({"sensors": configs, "updated_at": now_ts}, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(out)
    print("[Seeder] Seed pipeline completed successfully!")


if __name__ == "__main__":
    main()
