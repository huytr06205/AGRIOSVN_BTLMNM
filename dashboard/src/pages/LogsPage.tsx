import React, { useMemo, useState } from "react";
import { CheckCircle2, Clock, Pencil, Plus, Trash2 } from "lucide-react";
import { FarmLog, LogBundle, LogStatus } from "../types/farmos";

interface LogsPageProps {
  logs: FarmLog[]; isAdmin: boolean;
  onOpenNewLog: () => void; onOpenEditLog: (log: FarmLog) => void;
  onDeleteLog: (log: FarmLog) => void; onToggleLogStatus: (log: FarmLog) => void;
}

const LABELS: Record<LogBundle, { label: string; badge: string }> = {
  seeding: { label: "Gieo trồng", badge: "bg-emerald-100 text-emerald-800" },
  input: { label: "Tưới & Bón phân", badge: "bg-sky-100 text-sky-800" },
  activity: { label: "Chăm sóc", badge: "bg-indigo-100 text-indigo-800" },
  observation: { label: "Quan sát", badge: "bg-purple-100 text-purple-800" },
  harvest: { label: "Thu hoạch", badge: "bg-amber-100 text-amber-800" },
};

export const LogsPage: React.FC<LogsPageProps> = ({ logs, isAdmin, onOpenNewLog, onOpenEditLog, onDeleteLog, onToggleLogStatus }) => {
  const [bundleFilter, setBundleFilter] = useState<LogBundle | "all">("all");
  const [statusFilter, setStatusFilter] = useState<LogStatus | "all">("all");
  const filtered = useMemo(() => logs.filter((l) => (bundleFilter === "all" || l.bundle === bundleFilter) && (statusFilter === "all" || l.status === statusFilter)), [logs, bundleFilter, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Nhật ký canh tác & Kế hoạch (farmOS Logs)</h2>
          <p className="text-sm text-slate-500">Theo dõi hoạt động tưới tiêu, bón phân, quan sát sâu bệnh và thu hoạch</p>
        </div>
        <button onClick={onOpenNewLog} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm">
          <Plus className="h-4 w-4" />Ghi nhật ký mới
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap gap-1.5">
          {([["all", "Tất cả"], ["seeding", "Gieo trồng"], ["input", "Tưới & Bón phân"], ["activity", "Chăm sóc"], ["observation", "Quan sát"], ["harvest", "Thu hoạch"]] as const).map(([k, lbl]) => (
            <button key={k} onClick={() => setBundleFilter(k)} className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${bundleFilter === k ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{lbl}</button>
          ))}
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as LogStatus | "all")} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 outline-none">
          <option value="all">Mọi trạng thái</option><option value="pending">Chờ thực hiện</option><option value="done">Đã hoàn thành</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="py-3.5 px-4">Phân loại</th><th className="py-3.5 px-4">Công việc</th>
              <th className="py-3.5 px-4">Lô đất / Cây trồng</th><th className="py-3.5 px-4">Số lượng</th>
              <th className="py-3.5 px-4">Thời gian</th><th className="py-3.5 px-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filtered.map((log) => {
              const meta = LABELS[log.bundle];
              return (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 whitespace-nowrap"><span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${meta.badge}`}>{meta.label}</span></td>
                  <td className="py-3.5 px-4"><p className="font-semibold text-slate-900">{log.name}</p>{log.notes && <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{log.notes}</p>}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-600"><p className="font-medium text-slate-800">{log.plotName}</p>{log.plantName && <p>{log.plantName}</p>}</td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-slate-800 whitespace-nowrap">{log.quantityValue ? `${log.quantityValue} ${log.quantityUnit ?? "kg"}` : "--"}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">{new Date(log.timestamp).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button onClick={() => onToggleLogStatus(log)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold ${log.status === "done" ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-amber-50 text-amber-800 hover:bg-amber-100"}`}>
                        {log.status === "done" ? <><CheckCircle2 className="h-3.5 w-3.5" />Hoàn thành</> : <><Clock className="h-3.5 w-3.5" />Đánh dấu xong</>}
                      </button>
                      {isAdmin && (
                        <>
                          <button onClick={() => onOpenEditLog(log)} title="Sửa" className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700"><Pencil className="h-3.5 w-3.5" /></button>
                          <button onClick={() => onDeleteLog(log)} title="Xóa" className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
