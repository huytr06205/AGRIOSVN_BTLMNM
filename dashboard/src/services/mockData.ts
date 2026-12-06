import {
  FarmLog, FarmSnapshot, IotAlert, IotScenario, IotStatus, LandPlot, MetricKey, PlantCrop, PlantTypeTerm, SensorNode, TelemetryPoint,
} from "../types/farmos";
import { calculatePolygonAreaHa, getPolygonCenter, parseWktPolygon } from "./wktParser";

const now = Date.now();
const offsetIso = (h: number) => new Date(now + h * 3600_000).toISOString();

const makePlot = (id: string, name: string, landType: string, notes: string, wkt: string): LandPlot => {
  const polygon = parseWktPolygon(wkt);
  return { id, name, landType, status: "active", notes, wkt, polygon, areaHa: calculatePolygonAreaHa(polygon), center: getPolygonCenter(polygon) };
};

export const INITIAL_DEMO_PLOTS: LandPlot[] = [
  makePlot("demo-land-1", "Nhà kính A1 - Rau thủy canh", "bed", "Nhà kính màng PE công nghệ cao, tưới nhỏ giọt tự động.", "POLYGON ((108.4568 11.9412, 108.4578 11.9412, 108.4578 11.9405, 108.4568 11.9405, 108.4568 11.9412))"),
  makePlot("demo-land-2", "Nhà kính A2 - Cà chua bi Nova", "bed", "Giá thể xơ dừa sạch, điều khiển quạt theo cảm biến.", "POLYGON ((108.4580 11.9412, 108.4591 11.9412, 108.4591 11.9405, 108.4580 11.9405, 108.4580 11.9412))"),
  makePlot("demo-land-3", "Lô B1 - Dâu tây hữu cơ", "field", "Canh tác chuẩn VietGAP, luống phủ màng chống cỏ.", "POLYGON ((108.4568 11.9402, 108.4581 11.9402, 108.4581 11.9393, 108.4568 11.9393, 108.4568 11.9402))"),
  makePlot("demo-land-4", "Lô B2 - Dưa lưới Ichiba", "field", "Khu vực thoáng nắng Đông Nam, phù hợp tạo ngọt trái.", "POLYGON ((108.4583 11.9402, 108.4596 11.9402, 108.4596 11.9393, 108.4583 11.9393, 108.4583 11.9402))"),
];

export const INITIAL_DEMO_PLANT_TYPES: PlantTypeTerm[] = [
  { id: "pt-1", name: "Xà lách Lolo xanh" }, { id: "pt-2", name: "Cà chua bi Nova" },
  { id: "pt-3", name: "Dâu tây Nhật Hana" }, { id: "pt-4", name: "Dưa lưới Ichiba" },
];

export const INITIAL_DEMO_PLANTS: PlantCrop[] = [
  { id: "demo-plant-1", name: "Vụ Xà lách Lolo xanh - Đợt 04/2026", plantTypeId: "pt-1", plantTypeName: "Xà lách Lolo xanh", plotId: "demo-land-1", plotName: "Nhà kính A1 - Rau thủy canh", status: "active", plantedAt: offsetIso(-480), notes: "Ươm 1.200 cây con, chuyển lên giàn thủy canh NFT." },
  { id: "demo-plant-2", name: "Vụ Cà chua bi Nova - Nhà kính A2", plantTypeId: "pt-2", plantTypeName: "Cà chua bi Nova", plotId: "demo-land-2", plotName: "Nhà kính A2 - Cà chua bi Nova", status: "active", plantedAt: offsetIso(-720), notes: "Trồng 450 gốc 40x60cm, bấm ngọn tạo tán 2 thân." },
  { id: "demo-plant-3", name: "Vụ Dâu tây Nhật Hana - Lô B1", plantTypeId: "pt-3", plantTypeName: "Dâu tây Nhật Hana", plotId: "demo-land-3", plotName: "Lô B1 - Dâu tây hữu cơ", status: "active", plantedAt: offsetIso(-960), notes: "800 gốc cấy mô sạch bệnh, đang đậu quả rộ." },
  { id: "demo-plant-4", name: "Vụ Dưa lưới Ichiba - Lô B2", plantTypeId: "pt-4", plantTypeName: "Dưa lưới Ichiba", plotId: "demo-land-4", plotName: "Lô B2 - Dưa lưới Ichiba", status: "active", plantedAt: offsetIso(-600), notes: "360 dây dưa lưới, thụ phấn bổ sung bằng ong mật." },
];

export const INITIAL_DEMO_LOGS: FarmLog[] = [
  { id: "demo-log-1", bundle: "seeding", name: "Xuống giống: Vụ Xà lách Lolo xanh - Đợt 04/2026", status: "done", timestamp: offsetIso(-480), plotId: "demo-land-1", plotName: "Nhà kính A1 - Rau thủy canh", plantId: "demo-plant-1", plantName: "Vụ Xà lách Lolo xanh - Đợt 04/2026", notes: "Ươm 1.200 cây con." },
  { id: "demo-log-2", bundle: "input", name: "Tưới dinh dưỡng thủy canh EC 1.6 mS/cm", status: "done", timestamp: offsetIso(-72), plotId: "demo-land-1", plotName: "Nhà kính A1 - Rau thủy canh", plantId: "demo-plant-1", plantName: "Vụ Xà lách Lolo xanh - Đợt 04/2026", quantityValue: 120, quantityUnit: "lít", notes: "pH ổn định 6.0." },
  { id: "demo-log-3", bundle: "harvest", name: "Thu hoạch đợt 1 Xà lách Lolo xanh", status: "done", timestamp: offsetIso(-24), plotId: "demo-land-1", plotName: "Nhà kính A1 - Rau thủy canh", plantId: "demo-plant-1", plantName: "Vụ Xà lách Lolo xanh - Đợt 04/2026", quantityValue: 86.5, quantityUnit: "kg", notes: "Đóng gói giao siêu thị." },
  { id: "demo-log-4", bundle: "harvest", name: "Thu hoạch Cà chua bi Nova lứa 2", status: "done", timestamp: offsetIso(-18), plotId: "demo-land-2", plotName: "Nhà kính A2 - Cà chua bi Nova", plantId: "demo-plant-2", plantName: "Vụ Cà chua bi Nova - Nhà kính A2", quantityValue: 142, quantityUnit: "kg", notes: "Độ Brix trung bình 8.4." },
  { id: "demo-log-5", bundle: "observation", name: "Kiểm tra sâu bệnh và độ Brix Dâu tây", status: "done", timestamp: offsetIso(-10), plotId: "demo-land-3", plotName: "Lô B1 - Dâu tây hữu cơ", plantId: "demo-plant-3", plantName: "Vụ Dâu tây Nhật Hana - Lô B1", notes: "Tỷ lệ đậu quả đạt 92%." },
  { id: "demo-log-6", bundle: "harvest", name: "Thu hái Dâu tây Nhật Hana phiên sáng", status: "done", timestamp: offsetIso(-6), plotId: "demo-land-3", plotName: "Lô B1 - Dâu tây hữu cơ", plantId: "demo-plant-3", plantName: "Vụ Dâu tây Nhật Hana - Lô B1", quantityValue: 54.2, quantityUnit: "kg", notes: "Loại 1 (38kg) & loại 2 (16.2kg)." },
  { id: "demo-log-7", bundle: "input", name: "Bón phân Kali sunfat tạo ngọt Dưa lưới", status: "pending", timestamp: offsetIso(14), plotId: "demo-land-4", plotName: "Lô B2 - Dưa lưới Ichiba", plantId: "demo-plant-4", plantName: "Vụ Dưa lưới Ichiba - Lô B2", quantityValue: 18, quantityUnit: "kg", notes: "Tưới gốc 7h sáng." },
  { id: "demo-log-8", bundle: "activity", name: "Tỉa lá già và kiểm tra dây leo Cà chua bi", status: "pending", timestamp: offsetIso(24), plotId: "demo-land-2", plotName: "Nhà kính A2 - Cà chua bi Nova", plantId: "demo-plant-2", plantName: "Vụ Cà chua bi Nova - Nhà kính A2", notes: "Cắt lá gốc dưới chùm quả." },
  { id: "demo-log-9", bundle: "harvest", name: "Kế hoạch thu hoạch Dưa lưới Ichiba đợt 1", status: "pending", timestamp: offsetIso(72), plotId: "demo-land-4", plotName: "Lô B2 - Dưa lưới Ichiba", plantId: "demo-plant-4", plantName: "Vụ Dưa lưới Ichiba - Lô B2", quantityValue: 220, quantityUnit: "kg", notes: "Kiểm tra vân lưới trước khi cắt." },
];

export const createInitialDemoSnapshot = (): FarmSnapshot => ({
  plots: [...INITIAL_DEMO_PLOTS], plantTypes: [...INITIAL_DEMO_PLANT_TYPES], plants: [...INITIAL_DEMO_PLANTS], logs: [...INITIAL_DEMO_LOGS],
});

const SCENARIO_BIAS: Record<IotScenario, Record<MetricKey, number>> = {
  normal: { temperature: 0, soil_moisture: 0, air_humidity: 0 },
  drought: { temperature: 4, soil_moisture: -28, air_humidity: -18 },
  heatwave: { temperature: 11.5, soil_moisture: -16, air_humidity: -14 },
  heavy_rain: { temperature: -5, soil_moisture: 24, air_humidity: 22 },
};
const BASES: Record<string, Record<MetricKey, number>> = {
  "demo-land-1": { temperature: 22.0, soil_moisture: 68.0, air_humidity: 72.0 },
  "demo-land-2": { temperature: 25.0, soil_moisture: 62.0, air_humidity: 68.0 },
  "demo-land-3": { temperature: 20.5, soil_moisture: 66.0, air_humidity: 74.0 },
  "demo-land-4": { temperature: 26.5, soil_moisture: 58.0, air_humidity: 65.0 },
};

const makeSeries = (base: number, metric: MetricKey): TelemetryPoint[] => {
  const sec = Math.floor(Date.now() / 1000);
  return Array.from({ length: 13 }, (_, idx) => {
    const i = 12 - idx;
    const wave = Math.sin(i * 0.55) * (metric === "temperature" ? 1.6 : 2.8);
    return { timestamp: sec - i * 900, value: Number((base + wave + (Math.random() - 0.5) * 0.8).toFixed(2)) };
  });
};

export function createInitialDemoSensors(): SensorNode[] {
  const defs = [
    ["sensor-a1", "Cảm biến Nhà kính A1", "demo-land-1", "Nhà kính A1 - Rau thủy canh"],
    ["sensor-a2", "Cảm biến Nhà kính A2", "demo-land-2", "Nhà kính A2 - Cà chua bi Nova"],
    ["sensor-b1", "Cảm biến Lô B1 - Dâu tây", "demo-land-3", "Lô B1 - Dâu tây hữu cơ"],
    ["sensor-b2", "Cảm biến Lô B2 - Dưa lưới", "demo-land-4", "Lô B2 - Dưa lưới Ichiba"],
  ];
  const metrics: [MetricKey, string, string][] = [["temperature", "Nhiệt độ", "°C"], ["soil_moisture", "Độ ẩm đất", "%"], ["air_humidity", "Độ ẩm không khí", "%"]];
  return defs.map(([id, name, plotId, plotName]) => ({
    sensorId: id, sensorName: name, plotId, plotName,
    streams: metrics.map(([metric, label, unit]) => {
      const pts = makeSeries(BASES[plotId]?.[metric] ?? 24, metric);
      const last = pts[pts.length - 1];
      return { streamId: `${id}-${metric}`, name: `${name} - ${label}`, metric, label, unit, latestValue: last.value, latestTimestamp: last.timestamp, points: pts };
    }),
  }));
}

export function evaluateDemoAlerts(sensors: SensorNode[]): IotAlert[] {
  const rules: [MetricKey, (v: number) => boolean, (v: number) => "warning" | "critical", string, string, string][] = [
    ["soil_moisture", (v) => v < 40, (v) => (v < 30 ? "critical" : "warning"), "%", "dry", "Độ ẩm đất thấp, cần kích hoạt tưới nhỏ giọt"],
    ["soil_moisture", (v) => v > 85, () => "warning", "%", "wet", "Độ ẩm đất quá cao, kiểm tra thoát nước tránh úng rễ"],
    ["temperature", (v) => v > 32, () => "critical", "°C", "hot", "Nhiệt độ nhà kính cao, cần bật quạt thông gió / kéo lưới che"],
    ["temperature", (v) => v < 14, () => "warning", "°C", "cold", "Nhiệt độ thấp, cần đóng rèm giữ ấm nhà kính"],
    ["air_humidity", (v) => v > 88, () => "warning", "%", "humid", "Độ ẩm không khí cao, đề phòng nấm bệnh phấn trắng"],
  ];
  const out: IotAlert[] = [];
  for (const s of sensors) {
    for (const st of s.streams) {
      if (st.latestValue === null) continue;
      for (const [m, pred, sev, unit, tag, msg] of rules) {
        if (st.metric === m && pred(st.latestValue)) {
          out.push({ id: `alert-${st.streamId}-${tag}`, severity: sev(st.latestValue), metric: m, plotName: s.plotName, sensorName: s.sensorName, value: st.latestValue, unit, message: msg, timestamp: st.latestTimestamp ?? Math.floor(Date.now() / 1000) });
        }
      }
    }
  }
  return out;
}

export function stepDemoSensors(sensors: SensorNode[], scenario: IotScenario, status: IotStatus) {
  const sec = Math.floor(Date.now() / 1000);
  const nextSensors = sensors.map((s) => ({
    ...s,
    streams: s.streams.map((st) => {
      const target = (BASES[st.metric ? s.plotId : ""]?.[st.metric] ?? 24) + SCENARIO_BIAS[scenario][st.metric];
      const jitter = (Math.random() - 0.5) * (st.metric === "temperature" ? 1.4 : 2.6);
      const val = Number(Math.max(st.metric === "temperature" ? 5 : 10, Math.min(st.metric === "temperature" ? 45 : 99, target + jitter)).toFixed(2));
      return { ...st, latestValue: val, latestTimestamp: sec, points: [...st.points.slice(-59), { timestamp: sec, value: val }] };
    }),
  }));
  return { sensors: nextSensors, alerts: evaluateDemoAlerts(nextSensors), status: { ...status, scenario, lastPushAt: sec, totalPushed: status.totalPushed + nextSensors.length * 3 } };
}
