import React from "react";
import { Activity, MapPin, Pencil, Plus, Sprout, Trash2 } from "lucide-react";
import { FarmLog, LandPlot, PlantCrop, SensorNode } from "../types/farmos";
import { FarmMap } from "../components/FarmMap";

interface MapPageProps {
  plots: LandPlot[]; plants: PlantCrop[]; logs: FarmLog[]; sensors: SensorNode[];
  selectedPlotId: string | null; isAdmin: boolean;
  onSelectPlot: (id: string) => void;
  onOpenCreateLand: (wkt?: string) => void;
  onOpenEditLand: (plot: LandPlot) => void;
  onDeleteLand: (plot: LandPlot) => void;
  onOpenCreateLogForPlot: (plotId: string) => void;
}

export const MapPage: React.FC<MapPageProps> = ({
  plots, plants, logs, sensors, selectedPlotId, isAdmin,
  onSelectPlot, onOpenCreateLand, onOpenEditLand, onDeleteLand, onOpenCreateLogForPlot,
}) => {
  const active = plots.find((p) => p.id === selectedPlotId) ?? plots[0] ?? null;
  const plotPlants = active ? plants.filter((p) => p.plotId === active.id) : [];
  const plotLogs = active ? logs.filter((l) => l.plotId === active.id).slice(0, 5) : [];
  const plotSensor = active ? sensors.find((s) => s.plotId === active.id || s.plotName === active.name) : undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Bản đồ GIS lô đất & Nhà kính</h2>
          <p className="text-sm text-slate-500">
            {isAdmin ? "Chọn lô để sửa/xóa hoặc bấm \"Vẽ ranh giới lô mới\" tạo tài sản đất trên farmOS" : "Nhấp vào lô đất hoặc danh sách bên phải để xem vị trí và hiện trạng canh tác"}
          </p>
        </div>
        {isAdmin && (
          <button onClick={() => onOpenCreateLand()} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm">
            <Plus className="h-4 w-4" />Thêm lô đất mới
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8">
          <FarmMap plots={plots} plants={plants} sensors={sensors} selectedPlotId={active?.id ?? null} onSelectPlot={onSelectPlot}
            allowDraw={isAdmin} onFinishDraw={(wkt) => onOpenCreateLand(wkt)} heightClass="h-[580px]" />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2.5">Danh sách lô ({plots.length})</p>
            <div className="flex flex-wrap gap-2">
              {plots.map((p) => (
                <button key={p.id} onClick={() => onSelectPlot(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${active?.id === p.id ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
                  {p.name.split(" - ")[0]}
                </button>
              ))}
            </div>
          </div>

          {active && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                    <MapPin className="h-3 w-3" />{active.landType === "bed" ? "Nhà kính / Luống" : "Cánh đồng"}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-1.5">{active.name}</h3>
                </div>
                <span className="text-sm font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">{active.areaHa} ha</span>
              </div>

              {isAdmin && (
                <div className="flex gap-2">
                  <button onClick={() => onOpenEditLand(active)} className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold">
                    <Pencil className="h-3.5 w-3.5" />Sửa lô
                  </button>
                  <button onClick={() => onDeleteLand(active)} className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold">
                    <Trash2 className="h-3.5 w-3.5" />Xóa lô
                  </button>
                </div>
              )}

              {active.notes && <p className="text-xs text-slate-600 leading-relaxed">{active.notes}</p>}

              {plotSensor && (
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-2"><Activity className="h-3.5 w-3.5 text-sky-600" />Thông số cảm biến</p>
                  <div className="grid grid-cols-3 gap-2">
                    {plotSensor.streams.map((st) => (
                      <div key={st.streamId} className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 text-center">
                        <p className="text-[11px] text-slate-500">{st.label}</p>
                        <p className="text-sm font-bold text-slate-900 mt-0.5">{st.latestValue !== null ? `${st.latestValue}${st.unit}` : "--"}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-2"><Sprout className="h-3.5 w-3.5 text-emerald-600" />Cây trồng tại lô ({plotPlants.length})</p>
                {!plotPlants.length ? <p className="text-xs text-slate-400">Chưa gán vụ cây trồng.</p> : (
                  <div className="space-y-1.5">
                    {plotPlants.map((c) => (
                      <div key={c.id} className="px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200/60 text-xs">
                        <p className="font-semibold text-emerald-950">{c.name}</p>
                        <p className="text-emerald-700">Giống: {c.plantTypeName}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-slate-500">Nhật ký gần đây</p>
                  <button onClick={() => onOpenCreateLogForPlot(active.id)} className="text-xs font-semibold text-emerald-700 hover:underline">+ Ghi nhật ký lô này</button>
                </div>
                {!plotLogs.length ? <p className="text-xs text-slate-400">Chưa có nhật ký.</p> : (
                  <ul className="space-y-1.5">
                    {plotLogs.map((l) => (
                      <li key={l.id} className="text-xs flex items-center justify-between gap-2 py-1 border-b border-slate-100 last:border-none">
                        <span className="text-slate-700 truncate">{l.name}</span>
                        <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold ${l.status === "done" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>{l.status === "done" ? "Xong" : "Chờ"}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
