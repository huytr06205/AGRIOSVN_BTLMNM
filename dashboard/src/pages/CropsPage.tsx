import React, { useMemo, useState } from "react";
import { Calendar, MapPin, Pencil, Plus, Search, Sprout, Trash2 } from "lucide-react";
import { FarmLog, LandPlot, PlantCrop } from "../types/farmos";

interface CropsPageProps {
  plants: PlantCrop[]; plots: LandPlot[]; logs: FarmLog[]; isAdmin: boolean;
  onOpenCreatePlant: () => void; onOpenEditPlant: (crop: PlantCrop) => void;
  onDeletePlant: (crop: PlantCrop) => void; onOpenCreateLogForPlant: (crop: PlantCrop) => void;
}

export const CropsPage: React.FC<CropsPageProps> = ({
  plants, plots, logs, isAdmin, onOpenCreatePlant, onOpenEditPlant, onDeletePlant, onOpenCreateLogForPlant,
}) => {
  const [query, setQuery] = useState("");
  const [plotFilter, setPlotFilter] = useState("all");

  const filtered = useMemo(() => plants.filter((p) => {
    const q = query.toLowerCase();
    return (p.name.toLowerCase().includes(q) || p.plantTypeName.toLowerCase().includes(q)) && (plotFilter === "all" || p.plotId === plotFilter);
  }), [plants, query, plotFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Cây trồng & Quản lý Mùa vụ</h2>
          <p className="text-sm text-slate-500">Quản lý các vụ cây trồng (asset--plant) và sản lượng theo từng lô đất</p>
        </div>
        {isAdmin && (
          <button onClick={onOpenCreatePlant} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm">
            <Plus className="h-4 w-4" />Thêm vụ cây trồng
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm theo tên vụ mùa hoặc giống cây..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
        </div>
        <select value={plotFilter} onChange={(e) => setPlotFilter(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none">
          <option value="all">Tất cả lô đất</option>
          {plots.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((crop) => {
          const cLogs = logs.filter((l) => l.plantId === crop.id);
          const harvested = cLogs.filter((l) => l.bundle === "harvest" && l.status === "done" && l.quantityValue).reduce((a, l) => a + (l.quantityValue ?? 0), 0);
          const days = Math.max(1, Math.floor((Date.now() - new Date(crop.plantedAt).getTime()) / 86400_000));
          return (
            <div key={crop.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-emerald-300 transition">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold"><Sprout className="h-3.5 w-3.5" />{crop.plantTypeName}</span>
                  <span className="text-xs font-semibold text-slate-500">Ngày thứ {days}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-3">{crop.name}</h3>
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-emerald-600" />{crop.plotName}</span>
                  <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5 text-sky-600" />Xuống giống: {new Date(crop.plantedAt).toLocaleDateString("vi-VN")}</span>
                </div>
                {crop.notes && <p className="mt-3 text-xs text-slate-600 leading-relaxed">{crop.notes}</p>}
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-600">Đã thu: <strong className="text-slate-900">{harvested.toFixed(1)} kg</strong> • {cLogs.length} nhật ký</div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => onOpenCreateLogForPlant(crop)} className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold">+ Ghi nhật ký</button>
                  {isAdmin && (
                    <>
                      <button onClick={() => onOpenEditPlant(crop)} title="Sửa vụ" className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700"><Pencil className="h-3.5 w-3.5" /></button>
                      <button onClick={() => onDeletePlant(crop)} title="Xóa vụ" className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
