import React, { useMemo } from "react";
import { AlertTriangle, CheckCircle2, ClipboardList, MapPin, Plus, Sprout, Thermometer, Wheat } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FarmLog, IotAlert, LandPlot, PlantCrop, SensorNode } from "../types/farmos";
import { FarmMap } from "../components/FarmMap";

interface OverviewProps {
  plots: LandPlot[]; plants: PlantCrop[]; logs: FarmLog[]; sensors: SensorNode[]; alerts: IotAlert[];
  selectedPlotId: string | null; onSelectPlot: (id: string) => void;
  onOpenNewLog: () => void; onToggleLogStatus: (log: FarmLog) => void;
  onNavigateTab: (tab: "map" | "crops" | "logs" | "sensors") => void;
}

const ACCENT: Record<string, string> = {
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
  amber: "bg-amber-50 text-amber-700 border-amber-200/70",
  sky: "bg-sky-50 text-sky-700 border-sky-200/70",
  rose: "bg-rose-50 text-rose-700 border-rose-200/70",
};

const Kpi: React.FC<{ title: string; value: string; sub: string; icon: React.ReactNode; accent: string }> = ({ title, value, sub, icon, accent }) => (
  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex items-start justify-between gap-3">
    <div>
      <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{title}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{sub}</p>
    </div>
    <div className={`h-11 w-11 rounded-xl border flex items-center justify-center shrink-0 ${ACCENT[accent]}`}>{icon}</div>
  </div>
);

export const OverviewPage: React.FC<OverviewProps> = ({
  plots, plants, logs, sensors, alerts, selectedPlotId, onSelectPlot, onOpenNewLog, onToggleLogStatus, onNavigateTab,
}) => {
  const area = useMemo(() => plots.reduce((a, p) => a + p.areaHa, 0).toFixed(2), [plots]);
  const pending = useMemo(() => logs.filter((l) => l.status === "pending"), [logs]);
  const harvestKg = useMemo(() => logs.filter((l) => l.bundle === "harvest" && l.status === "done" && l.quantityValue).reduce((a, l) => a + (l.quantityValue ?? 0), 0), [logs]);
  const avgTemp = useMemo(() => {
    const t = sensors.map((s) => s.streams.find((x) => x.metric === "temperature")?.latestValue).filter((v): v is number => typeof v === "number");
    return t.length ? `${(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1)}°C` : "--";
  }, [sensors]);
  const chartData = useMemo(() => {
    const m = new Map<string, number>();
    logs.filter((l) => l.bundle === "harvest" && l.quantityValue).forEach((l) => {
      const k = l.plotName.split(" - ")[0] || l.plotName;
      m.set(k, (m.get(k) ?? 0) + (l.quantityValue ?? 0));
    });
    return Array.from(m, ([name, kg]) => ({ name, kg: Number(kg.toFixed(1)) }));
  }, [logs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Tổng quan nông trại thông minh</h2>
          <p className="text-sm text-slate-500">Theo dõi đất canh tác, mùa vụ, nhật ký và cảm biến IoT thời gian thực</p>
        </div>
        <button onClick={onOpenNewLog} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm">
          <Plus className="h-4 w-4" />Ghi nhật ký mới
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Kpi title="Lô đất canh tác" value={`${plots.length} lô (${area} ha)`} sub={`${plants.length} vụ cây đang hoạt động`} icon={<MapPin className="h-5 w-5" />} accent="emerald" />
        <Kpi title="Sản lượng đã thu" value={`${harvestKg.toFixed(1)} kg`} sub="Tổng hợp từ nhật ký thu hoạch" icon={<Wheat className="h-5 w-5" />} accent="amber" />
        <Kpi title="Nhiệt độ trung bình" value={avgTemp} sub={`${sensors.length} trạm cảm biến hoạt động`} icon={<Thermometer className="h-5 w-5" />} accent="sky" />
        <Kpi title="Việc chờ & Cảnh báo" value={`${pending.length} việc / ${alerts.length} cảnh báo`} sub={alerts.length ? "Có ngưỡng cần kiểm tra" : "Môi trường ổn định"} icon={alerts.length ? <AlertTriangle className="h-5 w-5" /> : <Sprout className="h-5 w-5" />} accent={alerts.length ? "rose" : "emerald"} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">Bản đồ phân khu lô đất (GIS / WKT)</h3>
            <button onClick={() => onNavigateTab("map")} className="text-xs font-semibold text-emerald-700 hover:underline">Mở bản đồ chi tiết &rarr;</button>
          </div>
          <FarmMap plots={plots} plants={plants} sensors={sensors} selectedPlotId={selectedPlotId} onSelectPlot={onSelectPlot} heightClass="h-[320px]" />
        </div>
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div><h3 className="text-sm font-bold text-slate-800">Sản lượng theo khu vực (kg)</h3><p className="text-xs text-slate-500">Kế hoạch & thực thu từ farmOS</p></div>
            <button onClick={() => onNavigateTab("crops")} className="text-xs font-semibold text-emerald-700 hover:underline">Xem mùa vụ &rarr;</button>
          </div>
          <div className="flex-1 min-h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} /><YAxis tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip formatter={(v: number) => [`${v} kg`, "Sản lượng"]} contentStyle={{ borderRadius: "10px", fontSize: "12px" }} />
                <Bar dataKey="kg" fill="#16a34a" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><ClipboardList className="h-4 w-4 text-amber-600" />Kế hoạch canh tác sắp tới</h3>
            <button onClick={() => onNavigateTab("logs")} className="text-xs font-semibold text-emerald-700 hover:underline">Tất cả nhật ký &rarr;</button>
          </div>
          {!pending.length ? <p className="text-sm text-slate-500 py-6 text-center">Tất cả công việc đã hoàn thành!</p> : (
            <div className="space-y-2.5">
              {pending.slice(0, 5).map((l) => (
                <div key={l.id} className="flex items-start justify-between gap-3 p-3 rounded-xl border border-slate-100 bg-slate-50/70">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{l.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{l.plotName} • {new Date(l.timestamp).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                  <button onClick={() => onToggleLogStatus(l)} className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" />Xong
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-rose-600" />Cảnh báo nông học IoT</h3>
            <button onClick={() => onNavigateTab("sensors")} className="text-xs font-semibold text-emerald-700 hover:underline">Giám sát IoT &rarr;</button>
          </div>
          {!alerts.length ? (
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-6 text-center">
              <p className="text-sm font-semibold text-emerald-800">Tất cả chỉ số môi trường đang nằm trong ngưỡng tối ưu</p>
              <p className="text-xs text-emerald-700/80 mt-1">Nhiệt độ & độ ẩm ổn định trên cả {sensors.length} trạm cảm biến.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {alerts.slice(0, 5).map((a) => (
                <div key={a.id} className={`p-3 rounded-xl border text-xs ${a.severity === "critical" ? "bg-rose-50 border-rose-200 text-rose-900" : "bg-amber-50 border-amber-200 text-amber-900"}`}>
                  <div className="flex justify-between font-bold"><span>{a.plotName}</span><span>{a.value}{a.unit}</span></div>
                  <p className="mt-1">{a.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
