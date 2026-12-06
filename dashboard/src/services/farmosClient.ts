import {
  ApiCredentials, ConnectionMode, FarmLog, FarmSnapshot, IotAlert, IotScenario, IotStatus, LandPlot, LogBundle, LogStatus, MetricKey, PlantCrop, SensorNode,
} from "../types/farmos";
import { calculatePolygonAreaHa, extractStringField, getPolygonCenter, parseWktPolygon } from "./wktParser";

const FARMOS_BASE = "/farmos-api";
const IOT_BASE = "/iot-api";

interface JRes {
  id: string;
  type: string;
  attributes?: Record<string, unknown>;
  relationships?: Record<string, { data?: { id: string; type: string } | { id: string; type: string }[] | null }>;
}
interface JList { data?: JRes[]; included?: JRes[]; }

const authHeader = (c: ApiCredentials) => `Basic ${btoa(String.fromCharCode(...new TextEncoder().encode(`${c.username}:${c.password}`)))}`;

async function japi<T>(path: string, creds: ApiCredentials, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/vnd.api+json", Authorization: authHeader(creds), ...(init?.headers as Record<string, string> | undefined) };
  if (init?.body && !headers["Content-Type"]) headers["Content-Type"] = "application/vnd.api+json";
  const r = await fetch(`${FARMOS_BASE}${path}`, { ...init, headers, credentials: "omit" });
  if (!r.ok) throw new Error(`farmOS HTTP ${r.status}: ${(await r.text().catch(() => "")).slice(0, 160)}`);
  return r.status === 204 ? (undefined as T) : ((await r.json()) as T);
}

const normTs = (raw: unknown): string => {
  if (typeof raw === "number" && Number.isFinite(raw)) return new Date(raw < 1e12 ? raw * 1000 : raw).toISOString();
  if (typeof raw === "string" && raw.trim()) {
    const n = Number(raw);
    if (Number.isFinite(n) && /^\d+$/.test(raw.trim())) return new Date(n < 1e12 ? n * 1000 : n).toISOString();
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return new Date().toISOString();
};

const relIds = (res: JRes, key: string): string[] => {
  const d = res.relationships?.[key]?.data;
  return !d ? [] : Array.isArray(d) ? d.map((x) => x.id) : [d.id];
};

const toPlot = (id: string, name: string, landType: string, wkt: string, notes: string, status = "active"): LandPlot => {
  const polygon = parseWktPolygon(wkt);
  return { id, name, landType, status, notes, wkt, polygon, areaHa: calculatePolygonAreaHa(polygon), center: getPolygonCenter(polygon) };
};

export async function detectConnectionMode(creds: ApiCredentials): Promise<{ mode: ConnectionMode; iotReachable: boolean }> {
  const [fOk, iOk] = await Promise.all([
    fetch(`${FARMOS_BASE}/api/asset/land?page[limit]=1`, { headers: { Accept: "application/vnd.api+json", Authorization: authHeader(creds) }, credentials: "omit" }).then((r) => r.ok).catch(() => false),
    fetch(`${IOT_BASE}/health`).then((r) => r.ok).catch(() => false),
  ]);
  return { mode: fOk ? "live" : "demo", iotReachable: iOk };
}

export async function fetchFarmSnapshot(creds: ApiCredentials): Promise<FarmSnapshot> {
  const [land, plant, pt, seed, inp, act, obs, harv] = await Promise.all([
    japi<JList>("/api/asset/land?page[limit]=100", creds),
    japi<JList>("/api/asset/plant?page[limit]=100", creds),
    japi<JList>("/api/taxonomy_term/plant_type?page[limit]=100", creds),
    japi<JList>("/api/log/seeding?page[limit]=100", creds),
    japi<JList>("/api/log/input?page[limit]=100", creds),
    japi<JList>("/api/log/activity?page[limit]=100", creds),
    japi<JList>("/api/log/observation?page[limit]=100", creds),
    japi<JList>("/api/log/harvest?include=quantity,quantity.units&page[limit]=100", creds),
  ]);

  const plots = (land.data ?? []).map((x) => toPlot(x.id, String(x.attributes?.name ?? "Lô đất"), String(x.attributes?.land_type ?? "field"), extractStringField(x.attributes?.intrinsic_geometry), extractStringField(x.attributes?.notes), String(x.attributes?.status ?? "active")));
  const plotMap = new Map(plots.map((p) => [p.id, p]));
  const plantTypes = (pt.data ?? []).map((t) => ({ id: t.id, name: String(t.attributes?.name ?? "Giống cây"), description: extractStringField(t.attributes?.description) }));
  const ptMap = new Map(plantTypes.map((t) => [t.id, t]));

  const rawLogs: { bundle: LogBundle; res: JRes }[] = [
    ...(seed.data ?? []).map((res) => ({ bundle: "seeding" as const, res })),
    ...(inp.data ?? []).map((res) => ({ bundle: "input" as const, res })),
    ...(act.data ?? []).map((res) => ({ bundle: "activity" as const, res })),
    ...(obs.data ?? []).map((res) => ({ bundle: "observation" as const, res })),
    ...(harv.data ?? []).map((res) => ({ bundle: "harvest" as const, res })),
  ];

  const plantLoc = new Map<string, { plotId: string; timestamp: string }>();
  for (const { res } of rawLogs) {
    const locs = relIds(res, "location"), assets = relIds(res, "asset");
    if (locs[0] && assets.length) {
      const ts = normTs(res.attributes?.timestamp);
      assets.forEach((id) => { if (!plantLoc.has(id)) plantLoc.set(id, { plotId: locs[0], timestamp: ts }); });
    }
  }

  const plants: PlantCrop[] = (plant.data ?? []).map((x) => {
    const ptId = relIds(x, "plant_type")[0] ?? "", loc = plantLoc.get(x.id), plotId = loc?.plotId ?? "";
    return { id: x.id, name: String(x.attributes?.name ?? "Cây trồng"), plantTypeId: ptId, plantTypeName: ptMap.get(ptId)?.name ?? "Chưa phân loại", plotId, plotName: plotMap.get(plotId)?.name ?? "Chưa gán lô", status: String(x.attributes?.status ?? "active"), plantedAt: loc?.timestamp ?? new Date().toISOString(), notes: extractStringField(x.attributes?.notes) };
  });
  const plantMap = new Map(plants.map((p) => [p.id, p]));
  const incMap = new Map((harv.included ?? []).map((i) => [i.id, i]));

  const logs: FarmLog[] = rawLogs.map(({ bundle, res }) => {
    const a = res.attributes ?? {}, plotId = relIds(res, "location")[0] ?? "", plantId = relIds(res, "asset")[0] ?? "";
    const qtyObj = relIds(res, "quantity")[0] ? incMap.get(relIds(res, "quantity")[0]) : undefined;
    const vObj = qtyObj?.attributes?.value as { decimal?: string | number } | number | undefined;
    const qVal = typeof vObj === "number" ? vObj : vObj && typeof vObj === "object" && vObj.decimal !== undefined && Number.isFinite(Number(vObj.decimal)) ? Number(vObj.decimal) : undefined;
    const unitId = qtyObj ? relIds(qtyObj, "units")[0] : "";
    const qUnit = typeof qtyObj?.attributes?.label === "string" && qtyObj.attributes.label ? qtyObj.attributes.label : unitId ? String(incMap.get(unitId)?.attributes?.name ?? "kg") : undefined;
    return { id: res.id, bundle, name: String(a.name ?? "Nhật ký"), status: (a.status === "pending" ? "pending" : "done") as LogStatus, timestamp: normTs(a.timestamp), plotId, plotName: plotMap.get(plotId)?.name ?? "Toàn trang trại", plantId, plantName: plantMap.get(plantId)?.name ?? "", quantityValue: qVal, quantityUnit: qVal !== undefined ? qUnit : undefined, notes: extractStringField(a.notes) };
  }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return { plots, plantTypes, plants, logs };
}

export async function createLandPlotRemote(creds: ApiCredentials, input: { name: string; landType: string; wkt: string; notes: string }): Promise<LandPlot> {
  const r = await japi<{ data: JRes }>("/api/asset/land", creds, {
    method: "POST",
    body: JSON.stringify({ data: { type: "asset--land", attributes: { name: input.name, status: "active", land_type: input.landType, is_fixed: true, is_location: true, intrinsic_geometry: { value: input.wkt }, notes: { value: input.notes, format: "default" } } } }),
  });
  return toPlot(r.data.id, input.name, input.landType, input.wkt, input.notes);
}

export async function updateLandPlotRemote(creds: ApiCredentials, id: string, input: { name: string; landType: string; wkt: string; notes: string }): Promise<LandPlot> {
  await japi(`/api/asset/land/${id}`, creds, {
    method: "PATCH",
    body: JSON.stringify({ data: { type: "asset--land", id, attributes: { name: input.name, land_type: input.landType, intrinsic_geometry: { value: input.wkt }, notes: { value: input.notes, format: "default" } } } }),
  });
  return toPlot(id, input.name, input.landType, input.wkt, input.notes);
}

const BUNDLES: LogBundle[] = ["seeding", "input", "activity", "observation", "harvest"];

async function detachFromLogs(creds: ApiCredentials, targetId: string, field: "location" | "asset"): Promise<void> {
  const lists = await Promise.all(BUNDLES.map((b) => japi<JList>(`/api/log/${b}?filter[${field}.id]=${targetId}&page[limit]=100`, creds).then((r) => ({ b, data: r.data ?? [] })).catch(() => ({ b, data: [] as JRes[] }))));
  for (const { b, data } of lists) {
    for (const res of data) {
      const raw = res.relationships?.[field]?.data;
      const arr = !raw ? [] : Array.isArray(raw) ? raw : [raw];
      const nextData = arr.filter((d) => d.id !== targetId);
      const body: Record<string, unknown> = { type: `log--${b}`, id: res.id, relationships: { [field]: { data: nextData } } };
      if (field === "location" && nextData.length === 0) body.attributes = { is_movement: false };
      await japi(`/api/log/${b}/${res.id}`, creds, { method: "PATCH", body: JSON.stringify({ data: body }) });
    }
  }
}

export const deleteLandPlotRemote = async (creds: ApiCredentials, id: string) => {
  await detachFromLogs(creds, id, "location");
  await japi<void>(`/api/asset/land/${id}`, creds, { method: "DELETE" });
};

export async function createPlantCropRemote(creds: ApiCredentials, input: { name: string; plantTypeId: string; plantTypeName: string; plotId: string; plotName: string; notes: string }): Promise<PlantCrop> {
  const rels = input.plantTypeId ? { plant_type: { data: [{ type: "taxonomy_term--plant_type", id: input.plantTypeId }] } } : {};
  const r = await japi<{ data: JRes }>("/api/asset/plant", creds, {
    method: "POST",
    body: JSON.stringify({ data: { type: "asset--plant", attributes: { name: input.name, status: "active", notes: { value: input.notes, format: "default" } }, relationships: rels } }),
  });
  const nowIso = new Date().toISOString();
  if (input.plotId) {
    await japi("/api/log/seeding", creds, {
      method: "POST",
      body: JSON.stringify({ data: { type: "log--seeding", attributes: { name: `Xuống giống: ${input.name}`, status: "done", timestamp: nowIso, is_movement: true, notes: { value: input.notes, format: "default" } }, relationships: { asset: { data: [{ type: "asset--plant", id: r.data.id }] }, location: { data: [{ type: "asset--land", id: input.plotId }] } } } }),
    });
  }
  return { id: r.data.id, ...input, status: "active", plantedAt: nowIso };
}

export async function updatePlantCropRemote(creds: ApiCredentials, id: string, prevPlotId: string, input: { name: string; plantTypeId: string; plantTypeName: string; plotId: string; plotName: string; notes: string }): Promise<void> {
  const rels = input.plantTypeId ? { plant_type: { data: [{ type: "taxonomy_term--plant_type", id: input.plantTypeId }] } } : {};
  await japi(`/api/asset/plant/${id}`, creds, {
    method: "PATCH",
    body: JSON.stringify({ data: { type: "asset--plant", id, attributes: { name: input.name, notes: { value: input.notes, format: "default" } }, relationships: rels } }),
  });
  if (input.plotId && input.plotId !== prevPlotId) {
    await japi("/api/log/activity", creds, {
      method: "POST",
      body: JSON.stringify({ data: { type: "log--activity", attributes: { name: `Chuyển lô: ${input.name}`, status: "done", timestamp: new Date().toISOString(), is_movement: true }, relationships: { asset: { data: [{ type: "asset--plant", id }] }, location: { data: [{ type: "asset--land", id: input.plotId }] } } } }),
    });
  }
}

export const deletePlantCropRemote = async (creds: ApiCredentials, id: string) => {
  await detachFromLogs(creds, id, "asset");
  await japi<void>(`/api/asset/plant/${id}`, creds, { method: "DELETE" });
};

async function buildLogRels(creds: ApiCredentials, input: { plotId: string; plantId: string; quantityValue?: number; quantityUnit?: string }) {
  const rels: Record<string, unknown> = {};
  if (input.plantId) rels.asset = { data: [{ type: "asset--plant", id: input.plantId }] };
  if (input.plotId) rels.location = { data: [{ type: "asset--land", id: input.plotId }] };
  if (input.quantityValue && input.quantityValue > 0) {
    try {
      const q = await japi<{ data: JRes }>("/api/quantity/standard", creds, {
        method: "POST",
        body: JSON.stringify({ data: { type: "quantity--standard", attributes: { value: { decimal: String(input.quantityValue) }, measure: input.quantityUnit === "kg" ? "weight" : "count", label: input.quantityUnit ?? "kg" } } }),
      });
      rels.quantity = { data: [{ type: "quantity--standard", id: q.data.id }] };
    } catch { /* optional */ }
  }
  return rels;
}

export async function createFarmLogRemote(creds: ApiCredentials, input: Omit<FarmLog, "id">): Promise<FarmLog> {
  const rels = await buildLogRels(creds, input);
  const r = await japi<{ data: JRes }>(`/api/log/${input.bundle}`, creds, {
    method: "POST",
    body: JSON.stringify({ data: { type: `log--${input.bundle}`, attributes: { name: input.name, status: input.status, timestamp: new Date(input.timestamp).toISOString(), notes: { value: input.notes, format: "default" } }, relationships: rels } }),
  });
  return { id: r.data.id, ...input };
}

export async function updateFarmLogRemote(creds: ApiCredentials, id: string, input: Omit<FarmLog, "id">): Promise<void> {
  const rels = await buildLogRels(creds, input);
  await japi(`/api/log/${input.bundle}/${id}`, creds, {
    method: "PATCH",
    body: JSON.stringify({ data: { type: `log--${input.bundle}`, id, attributes: { name: input.name, status: input.status, timestamp: new Date(input.timestamp).toISOString(), notes: { value: input.notes, format: "default" } }, relationships: rels } }),
  });
}

export const deleteFarmLogRemote = (creds: ApiCredentials, bundle: LogBundle, id: string) => japi<void>(`/api/log/${bundle}/${id}`, creds, { method: "DELETE" });

export async function toggleLogStatusRemote(creds: ApiCredentials, log: FarmLog): Promise<LogStatus> {
  const next: LogStatus = log.status === "done" ? "pending" : "done";
  await japi(`/api/log/${log.bundle}/${log.id}`, creds, { method: "PATCH", body: JSON.stringify({ data: { type: `log--${log.bundle}`, id: log.id, attributes: { status: next } } }) });
  return next;
}

export async function fetchIotRemote(): Promise<{ status: IotStatus; sensors: SensorNode[]; alerts: IotAlert[] }> {
  const [sRes, rRes, aRes] = await Promise.all([fetch(`${IOT_BASE}/status`), fetch(`${IOT_BASE}/readings`), fetch(`${IOT_BASE}/alerts`)]);
  if (!sRes.ok || !rRes.ok || !aRes.ok) throw new Error("IoT Simulator API không phản hồi");
  const [sr, rr, ar] = await Promise.all([sRes.json(), rRes.json(), aRes.json()]);
  return {
    status: { running: Boolean(sr.running), scenario: (sr.scenario ?? "normal") as IotScenario, intervalSeconds: Number(sr.interval_seconds ?? 15), sensorCount: Number(sr.sensor_count ?? 0), streamCount: Number(sr.stream_count ?? 0), lastPushAt: sr.last_push_at ?? null, totalPushed: Number(sr.total_pushed ?? 0), lastError: sr.last_error ?? null },
    sensors: (rr.sensors ?? []).map((s: Record<string, unknown>) => ({
      sensorId: String(s.sensor_id ?? ""), sensorName: String(s.sensor_name ?? ""), plotId: String(s.plot_id ?? ""), plotName: String(s.plot_name ?? ""),
      streams: ((s.streams as Record<string, unknown>[]) ?? []).map((st) => ({ streamId: String(st.stream_id ?? ""), name: String(st.name ?? ""), metric: String(st.metric ?? "temperature") as MetricKey, label: String(st.label ?? ""), unit: String(st.unit ?? ""), latestValue: typeof st.latest_value === "number" ? st.latest_value : null, latestTimestamp: typeof st.latest_timestamp === "number" ? st.latest_timestamp : null, points: (st.points as { timestamp: number; value: number }[]) ?? [] })),
    })),
    alerts: (ar.alerts ?? []).map((a: Record<string, unknown>) => ({ id: String(a.id ?? ""), severity: a.severity === "critical" ? "critical" : "warning", metric: String(a.metric ?? "temperature") as MetricKey, plotName: String(a.plot_name ?? ""), sensorName: String(a.sensor_name ?? ""), value: Number(a.value ?? 0), unit: String(a.unit ?? ""), message: String(a.message ?? ""), timestamp: Number(a.timestamp ?? Math.floor(Date.now() / 1000)) })),
  };
}

export const setIotScenarioRemote = async (scenario: IotScenario) => {
  const r = await fetch(`${IOT_BASE}/scenario`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scenario }) });
  if (!r.ok) throw new Error(`Lỗi đổi kịch bản (${r.status})`);
};
export const toggleIotRemote = async () => {
  const r = await fetch(`${IOT_BASE}/toggle`, { method: "POST" });
  if (!r.ok) throw new Error(`Lỗi tạm dừng/tiếp tục (${r.status})`);
  return Boolean((await r.json()).running);
};
export const triggerIotPushRemote = async () => {
  const r = await fetch(`${IOT_BASE}/push-now`, { method: "POST" });
  if (!r.ok) throw new Error(`Lỗi gửi dữ liệu (${r.status})`);
};
