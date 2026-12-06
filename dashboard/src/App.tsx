import React, { useCallback, useEffect, useState } from "react";
import { ApiCredentials, ConnectionMode, FarmLog, FarmSnapshot, IotAlert, IotScenario, IotStatus, LandPlot, PlantCrop, SensorNode } from "./types/farmos";
import { createInitialDemoSensors, createInitialDemoSnapshot, evaluateDemoAlerts, stepDemoSensors } from "./services/mockData";
import {
  createFarmLogRemote, createLandPlotRemote, createPlantCropRemote, deleteFarmLogRemote, deleteLandPlotRemote, deletePlantCropRemote,
  detectConnectionMode, fetchFarmSnapshot, fetchIotRemote, setIotScenarioRemote, toggleIotRemote, toggleLogStatusRemote, triggerIotPushRemote,
  updateFarmLogRemote, updateLandPlotRemote, updatePlantCropRemote,
} from "./services/farmosClient";
import { calculatePolygonAreaHa, getPolygonCenter, parseWktPolygon } from "./services/wktParser";
import { NavTab, Sidebar } from "./components/Sidebar";
import { ApiSettingsModal, LandFormModal, LogFormModal, PlantFormModal } from "./components/CrudModals";
import { OverviewPage } from "./pages/OverviewPage";
import { MapPage } from "./pages/MapPage";
import { CropsPage } from "./pages/CropsPage";
import { LogsPage } from "./pages/LogsPage";
import { SensorsPage } from "./pages/SensorsPage";

const INIT_IOT: IotStatus = { running: true, scenario: "normal", intervalSeconds: 30, sensorCount: 4, streamCount: 12, lastPushAt: Math.floor(Date.now() / 1000), totalPushed: 48, lastError: null };

export const App: React.FC = () => {
  const isAdmin = window.location.port === "8080" || new URLSearchParams(window.location.search).get("role") === "admin";
  const [tab, setTab] = useState<NavTab>("overview");
  const [mode, setMode] = useState<ConnectionMode>("demo");
  const [iotLive, setIotLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creds, setCreds] = useState<ApiCredentials>({ username: "admin", password: "admin123" });
  const [snap, setSnap] = useState<FarmSnapshot>(() => createInitialDemoSnapshot());
  const [sensors, setSensors] = useState<SensorNode[]>(() => createInitialDemoSensors());
  const [alerts, setAlerts] = useState<IotAlert[]>(() => evaluateDemoAlerts(createInitialDemoSensors()));
  const [iotStatus, setIotStatus] = useState<IotStatus>(INIT_IOT);
  const [plotId, setPlotId] = useState<string | null>(() => createInitialDemoSnapshot().plots[0]?.id ?? null);

  const [landModal, setLandModal] = useState<{ open: boolean; editing: LandPlot | null; wkt?: string }>({ open: false, editing: null });
  const [plantModal, setPlantModal] = useState<{ open: boolean; editing: PlantCrop | null }>({ open: false, editing: null });
  const [logModal, setLogModal] = useState<{ open: boolean; editing: FarmLog | null; plotId?: string; plantId?: string }>({ open: false, editing: null });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 3500);
  }, []);

  const syncAll = useCallback(async (c?: ApiCredentials) => {
    const activeCreds = c ?? creds;
    setLoading(true);
    try {
      const conn = await detectConnectionMode(activeCreds);
      setMode(conn.mode);
      setIotLive(conn.iotReachable);
      if (conn.mode === "live") {
        const data = await fetchFarmSnapshot(activeCreds);
        if (data.plots.length) {
          setSnap(data);
          setPlotId((prev) => (data.plots.some((p) => p.id === prev) ? prev : data.plots[0].id));
        }
      }
      if (conn.iotReachable) {
        const iot = await fetchIotRemote();
        setIotStatus(iot.status);
        if (iot.sensors.length) setSensors(iot.sensors);
        setAlerts(iot.alerts);
      }
    } catch { setMode("demo"); setIotLive(false); } finally { setLoading(false); }
  }, [creds]);

  useEffect(() => { void syncAll(); }, [syncAll]);

  useEffect(() => {
    const id = window.setInterval(async () => {
      if (document.hidden) return;
      if (iotLive) {
        try { const iot = await fetchIotRemote(); setIotStatus(iot.status); if (iot.sensors.length) setSensors(iot.sensors); setAlerts(iot.alerts); } catch { /* ignore */ }
      } else if (iotStatus.running) {
        setSensors((prev) => { const n = stepDemoSensors(prev, iotStatus.scenario, iotStatus); setAlerts(n.alerts); setIotStatus(n.status); return n.sensors; });
      }
    }, 30000);
    return () => window.clearInterval(id);
  }, [iotLive, iotStatus]);

  const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Thao tác thất bại");

  const saveLand = async (input: { name: string; landType: string; wkt: string; notes: string }, editId?: string) => {
    try {
      const polygon = parseWktPolygon(input.wkt);
      const updated: LandPlot = { id: editId ?? `demo-land-${Date.now()}`, ...input, status: "active", polygon, areaHa: calculatePolygonAreaHa(polygon), center: getPolygonCenter(polygon) };
      const saved = mode === "live" ? (editId ? await updateLandPlotRemote(creds, editId, input) : await createLandPlotRemote(creds, input)) : updated;
      setSnap((prev) => ({
        ...prev,
        plots: editId ? prev.plots.map((p) => (p.id === editId ? saved : p)) : [...prev.plots, saved],
        plants: editId ? prev.plants.map((c) => (c.plotId === editId ? { ...c, plotName: saved.name } : c)) : prev.plants,
      }));
      setPlotId(saved.id);
      notify(editId ? `Đã cập nhật lô "${saved.name}"` : `Đã thêm lô "${saved.name}"`);
    } catch (e) { notify(`Lỗi lưu lô đất: ${errMsg(e)}`); }
  };

  const removeLand = async (plot: LandPlot) => {
    if (!window.confirm(`Xác nhận xóa lô đất "${plot.name}"?`)) return;
    try {
      if (mode === "live") await deleteLandPlotRemote(creds, plot.id);
      setSnap((prev) => {
        const plots = prev.plots.filter((p) => p.id !== plot.id);
        if (plotId === plot.id) setPlotId(plots[0]?.id ?? null);
        return {
          ...prev,
          plots,
          plants: prev.plants.map((c) => (c.plotId === plot.id ? { ...c, plotId: "", plotName: "Chưa gán lô" } : c)),
          logs: prev.logs.map((l) => (l.plotId === plot.id ? { ...l, plotId: "", plotName: "Toàn trang trại" } : l)),
        };
      });
      notify(`Đã xóa lô "${plot.name}"`);
    } catch (e) { notify(`Không xóa được lô: ${errMsg(e)}`); }
  };

  const savePlant = async (input: { name: string; plantTypeId: string; plantTypeName: string; plotId: string; plotName: string; notes: string }, editCrop?: PlantCrop) => {
    try {
      if (editCrop) {
        if (mode === "live") await updatePlantCropRemote(creds, editCrop.id, editCrop.plotId, input);
        setSnap((prev) => ({ ...prev, plants: prev.plants.map((p) => (p.id === editCrop.id ? { ...p, ...input } : p)) }));
        notify(`Đã cập nhật vụ "${input.name}"`);
      } else {
        const created: PlantCrop = mode === "live" ? await createPlantCropRemote(creds, input) : { id: `demo-plant-${Date.now()}`, ...input, status: "active", plantedAt: new Date().toISOString() };
        setSnap((prev) => ({ ...prev, plants: [created, ...prev.plants] }));
        notify(`Đã thêm vụ "${created.name}"`);
      }
    } catch (e) { notify(`Lỗi lưu vụ trồng: ${errMsg(e)}`); }
  };

  const removePlant = async (crop: PlantCrop) => {
    if (!window.confirm(`Xác nhận xóa vụ cây trồng "${crop.name}"?`)) return;
    try {
      if (mode === "live") await deletePlantCropRemote(creds, crop.id);
      setSnap((prev) => ({ ...prev, plants: prev.plants.filter((p) => p.id !== crop.id) }));
      notify(`Đã xóa vụ "${crop.name}"`);
    } catch (e) { notify(`Không xóa được vụ trồng: ${errMsg(e)}`); }
  };

  const saveLog = async (input: Omit<FarmLog, "id">, editLog?: FarmLog) => {
    try {
      if (editLog) {
        if (mode === "live") await updateFarmLogRemote(creds, editLog.id, input);
        setSnap((prev) => ({ ...prev, logs: prev.logs.map((l) => (l.id === editLog.id ? { ...input, id: editLog.id } : l)) }));
        notify(`Đã cập nhật nhật ký "${input.name}"`);
      } else {
        const created: FarmLog = mode === "live" ? await createFarmLogRemote(creds, input) : { id: `demo-log-${Date.now()}`, ...input };
        setSnap((prev) => ({ ...prev, logs: [created, ...prev.logs] }));
        notify(`Đã lưu nhật ký "${created.name}"`);
      }
    } catch (e) { notify(`Lỗi lưu nhật ký: ${errMsg(e)}`); }
  };

  const removeLog = async (log: FarmLog) => {
    if (!window.confirm(`Xác nhận xóa nhật ký "${log.name}"?`)) return;
    try {
      if (mode === "live") await deleteFarmLogRemote(creds, log.bundle, log.id);
      setSnap((prev) => ({ ...prev, logs: prev.logs.filter((l) => l.id !== log.id) }));
      notify(`Đã xóa nhật ký "${log.name}"`);
    } catch (e) { notify(`Không xóa được nhật ký: ${errMsg(e)}`); }
  };

  const toggleLog = async (log: FarmLog) => {
    try {
      const next: FarmLog["status"] = log.status === "done" ? "pending" : "done";
      if (mode === "live") await toggleLogStatusRemote(creds, log);
      setSnap((prev) => ({ ...prev, logs: prev.logs.map((l) => (l.id === log.id ? { ...l, status: next } : l)) }));
      notify(next === "done" ? `Đã hoàn thành: ${log.name}` : `Đã chuyển về chờ làm: ${log.name}`);
    } catch (e) { notify(`Lỗi cập nhật trạng thái: ${errMsg(e)}`); }
  };

  const changeScenario = async (s: IotScenario) => {
    if (iotLive) { await setIotScenarioRemote(s); const iot = await fetchIotRemote(); setIotStatus(iot.status); if (iot.sensors.length) setSensors(iot.sensors); setAlerts(iot.alerts); }
    else { const n = stepDemoSensors(sensors, s, iotStatus); setSensors(n.sensors); setAlerts(n.alerts); setIotStatus(n.status); }
    notify(`Đã chuyển kịch bản cảm biến: ${s}`);
  };

  const toggleIot = async () => {
    const running = iotLive ? await toggleIotRemote() : !iotStatus.running;
    setIotStatus((p) => ({ ...p, running }));
  };

  const pushNow = async () => {
    if (iotLive) { await triggerIotPushRemote(); const iot = await fetchIotRemote(); setIotStatus(iot.status); if (iot.sensors.length) setSensors(iot.sensors); setAlerts(iot.alerts); }
    else { const n = stepDemoSensors(sensors, iotStatus.scenario, iotStatus); setSensors(n.sensors); setAlerts(n.alerts); setIotStatus(n.status); }
    notify("Đã cập nhật dữ liệu cảm biến mới nhất");
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar activeTab={tab} onSelectTab={setTab} mode={mode} isAdmin={isAdmin} alertCount={alerts.length}
        pendingLogCount={snap.logs.filter((l) => l.status === "pending").length} loading={loading}
        onRefresh={() => void syncAll()} onOpenSettings={() => setSettingsOpen(true)} />

      <main className="flex-1 min-w-0 p-6 lg:p-8 overflow-y-auto">
        {tab === "overview" && <OverviewPage plots={snap.plots} plants={snap.plants} logs={snap.logs} sensors={sensors} alerts={alerts} selectedPlotId={plotId} onSelectPlot={setPlotId} onOpenNewLog={() => setLogModal({ open: true, editing: null })} onToggleLogStatus={(l) => void toggleLog(l)} onNavigateTab={setTab} />}
        {tab === "map" && <MapPage plots={snap.plots} plants={snap.plants} logs={snap.logs} sensors={sensors} selectedPlotId={plotId} isAdmin={isAdmin} onSelectPlot={setPlotId} onOpenCreateLand={(wkt) => setLandModal({ open: true, editing: null, wkt })} onOpenEditLand={(p) => setLandModal({ open: true, editing: p })} onDeleteLand={(p) => void removeLand(p)} onOpenCreateLogForPlot={(id) => setLogModal({ open: true, editing: null, plotId: id })} />}
        {tab === "crops" && <CropsPage plants={snap.plants} plots={snap.plots} logs={snap.logs} isAdmin={isAdmin} onOpenCreatePlant={() => setPlantModal({ open: true, editing: null })} onOpenEditPlant={(c) => setPlantModal({ open: true, editing: c })} onDeletePlant={(c) => void removePlant(c)} onOpenCreateLogForPlant={(c) => setLogModal({ open: true, editing: null, plotId: c.plotId, plantId: c.id })} />}
        {tab === "logs" && <LogsPage logs={snap.logs} isAdmin={isAdmin} onOpenNewLog={() => setLogModal({ open: true, editing: null })} onOpenEditLog={(l) => setLogModal({ open: true, editing: l })} onDeleteLog={(l) => void removeLog(l)} onToggleLogStatus={(l) => void toggleLog(l)} />}
        {tab === "sensors" && <SensorsPage sensors={sensors} alerts={alerts} iotStatus={iotStatus} isAdmin={isAdmin} onChangeScenario={(s) => void changeScenario(s)} onToggleRunning={() => void toggleIot()} onPushNow={() => void pushNow()} />}
      </main>

      <LandFormModal open={landModal.open} editing={landModal.editing} initialWkt={landModal.wkt} onClose={() => setLandModal({ open: false, editing: null })} onSubmit={saveLand} />
      <PlantFormModal open={plantModal.open} editing={plantModal.editing} plots={snap.plots} plantTypes={snap.plantTypes} onClose={() => setPlantModal({ open: false, editing: null })} onSubmit={savePlant} />
      <LogFormModal open={logModal.open} editing={logModal.editing} plots={snap.plots} plants={snap.plants} defaultPlotId={logModal.plotId} defaultPlantId={logModal.plantId} onClose={() => setLogModal({ open: false, editing: null })} onSubmit={saveLog} />
      <ApiSettingsModal open={settingsOpen} creds={creds} onClose={() => setSettingsOpen(false)} onSave={(c) => { setCreds(c); void syncAll(c); }} />
      {toast && <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-xl border border-slate-700">{toast}</div>}
    </div>
  );
};
export default App;
