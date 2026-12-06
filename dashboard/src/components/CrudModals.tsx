import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { ApiCredentials, FarmLog, LandPlot, LogBundle, LogStatus, PlantCrop, PlantTypeTerm } from "../types/farmos";

const SAMPLE_WKT = "POLYGON ((108.4598 11.9412, 108.4608 11.9412, 108.4608 11.9404, 108.4598 11.9404, 108.4598 11.9412))";
const INPUT_CLS = "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none";

const Shell: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg border border-slate-200 overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
        <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button>
      </div>
      {children}
    </div>
  </div>
);

export const LandFormModal: React.FC<{
  open: boolean; editing: LandPlot | null; initialWkt?: string; onClose: () => void;
  onSubmit: (p: { name: string; landType: string; wkt: string; notes: string }, editId?: string) => Promise<void>;
}> = ({ open, editing, initialWkt, onClose, onSubmit }) => {
  const [name, setName] = useState("");
  const [landType, setLandType] = useState("field");
  const [wkt, setWkt] = useState(SAMPLE_WKT);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(editing?.name ?? "");
    setLandType(editing?.landType ?? "field");
    setWkt(editing?.wkt || initialWkt || SAMPLE_WKT);
    setNotes(editing?.notes ?? "");
  }, [open, editing, initialWkt]);

  if (!open) return null;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try { await onSubmit({ name: name.trim(), landType, wkt: wkt.trim() || SAMPLE_WKT, notes: notes.trim() }, editing?.id); onClose(); } finally { setBusy(false); }
  };

  return (
    <Shell title={editing ? "Chỉnh sửa lô đất (PATCH)" : "Thêm lô đất / nhà kính mới"} onClose={onClose}>
      <form onSubmit={submit} className="p-6 space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Tên lô đất *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Lô Cánh đồng Mường Thanh" className={INPUT_CLS} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Phân loại</label>
            <select value={landType} onChange={(e) => setLandType(e.target.value)} className={INPUT_CLS}>
              <option value="field">Cánh đồng</option><option value="bed">Nhà kính / Luống</option><option value="paddock">Bãi chăn thả</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Tọa độ ranh giới (WKT POLYGON)</label>
          <textarea rows={3} value={wkt} onChange={(e) => setWkt(e.target.value)} className={`${INPUT_CLS} text-xs font-mono`} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Ghi chú hạ tầng</label>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={INPUT_CLS} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100">Hủy</button>
          <button type="submit" disabled={busy} className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50">{busy ? "Đang lưu..." : editing ? "Cập nhật" : "Tạo lô đất"}</button>
        </div>
      </form>
    </Shell>
  );
};

export const PlantFormModal: React.FC<{
  open: boolean; editing: PlantCrop | null; plots: LandPlot[]; plantTypes: PlantTypeTerm[]; onClose: () => void;
  onSubmit: (p: { name: string; plantTypeId: string; plantTypeName: string; plotId: string; plotName: string; notes: string }, editCrop?: PlantCrop) => Promise<void>;
}> = ({ open, editing, plots, plantTypes, onClose, onSubmit }) => {
  const [name, setName] = useState("");
  const [ptId, setPtId] = useState("");
  const [plotId, setPlotId] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(editing?.name ?? "");
    setPtId(editing?.plantTypeId || plantTypes[0]?.id || "");
    setPlotId(editing?.plotId || plots[0]?.id || "");
    setNotes(editing?.notes ?? "");
  }, [open, editing, plots, plantTypes]);

  if (!open) return null;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const pt = plantTypes.find((t) => t.id === ptId), plot = plots.find((p) => p.id === plotId);
      await onSubmit({ name: name.trim(), plantTypeId: ptId, plantTypeName: pt?.name ?? "Giống cây", plotId, plotName: plot?.name ?? "Chưa gán lô", notes: notes.trim() }, editing ?? undefined);
      onClose();
    } finally { setBusy(false); }
  };

  return (
    <Shell title={editing ? "Chỉnh sửa vụ cây trồng" : "Tạo vụ cây trồng mới"} onClose={onClose}>
      <form onSubmit={submit} className="p-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Tên vụ mùa *</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Vụ Cải bó xôi - Đợt 05/2026" className={INPUT_CLS} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Giống cây</label>
            <select value={ptId} onChange={(e) => setPtId(e.target.value)} className={INPUT_CLS}>
              {plantTypes.map((pt) => <option key={pt.id} value={pt.id}>{pt.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Gán vào lô đất</label>
            <select value={plotId} onChange={(e) => setPlotId(e.target.value)} className={INPUT_CLS}>
              {plots.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Kỹ thuật canh tác</label>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={INPUT_CLS} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100">Hủy</button>
          <button type="submit" disabled={busy} className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50">{busy ? "Đang lưu..." : editing ? "Cập nhật" : "Tạo vụ trồng"}</button>
        </div>
      </form>
    </Shell>
  );
};

const BUNDLES: [LogBundle, string][] = [["activity", "Chăm sóc"], ["input", "Tưới / Bón phân"], ["observation", "Quan sát"], ["harvest", "Thu hoạch"], ["seeding", "Gieo trồng"]];

export const LogFormModal: React.FC<{
  open: boolean; editing: FarmLog | null; plots: LandPlot[]; plants: PlantCrop[]; defaultPlotId?: string; defaultPlantId?: string; onClose: () => void;
  onSubmit: (p: Omit<FarmLog, "id">, editLog?: FarmLog) => Promise<void>;
}> = ({ open, editing, plots, plants, defaultPlotId, defaultPlantId, onClose, onSubmit }) => {
  const [bundle, setBundle] = useState<LogBundle>("activity");
  const [name, setName] = useState("");
  const [status, setStatus] = useState<LogStatus>("done");
  const [plotId, setPlotId] = useState("");
  const [plantId, setPlantId] = useState("");
  const [dateStr, setDateStr] = useState("");
  const [qty, setQty] = useState("");
  const [unit, setUnit] = useState("kg");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setBundle(editing?.bundle ?? "activity");
    setName(editing?.name ?? "");
    setStatus(editing?.status ?? "done");
    setPlotId(editing?.plotId ?? defaultPlotId ?? plots[0]?.id ?? "");
    setPlantId(editing?.plantId ?? defaultPlantId ?? plants[0]?.id ?? "");
    setDateStr((editing?.timestamp ?? new Date().toISOString()).slice(0, 16));
    setQty(editing?.quantityValue !== undefined ? String(editing.quantityValue) : "");
    setUnit(editing?.quantityUnit ?? "kg");
    setNotes(editing?.notes ?? "");
  }, [open, editing, defaultPlotId, defaultPlantId, plots, plants]);

  if (!open) return null;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const plot = plots.find((p) => p.id === plotId), plant = plants.find((p) => p.id === plantId), num = qty ? Number(qty) : undefined;
      await onSubmit({
        bundle, name: name.trim(), status, timestamp: new Date(dateStr).toISOString(), plotId, plotName: plot?.name ?? "Toàn trang trại",
        plantId, plantName: plant?.name ?? "", quantityValue: num && num > 0 ? num : undefined, quantityUnit: num && num > 0 ? unit : undefined, notes: notes.trim(),
      }, editing ?? undefined);
      onClose();
    } finally { setBusy(false); }
  };

  return (
    <Shell title={editing ? "Chỉnh sửa nhật ký" : "Ghi nhật ký canh tác mới"} onClose={onClose}>
      <form onSubmit={submit} className="p-6 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Loại nhật ký</label>
            <select disabled={Boolean(editing)} value={bundle} onChange={(e) => setBundle(e.target.value as LogBundle)} className={`${INPUT_CLS} disabled:bg-slate-100`}>
              {BUNDLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Trạng thái</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as LogStatus)} className={INPUT_CLS}>
              <option value="done">Đã hoàn thành</option><option value="pending">Kế hoạch (Chờ làm)</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Tên công việc *</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Tưới nhỏ giọt bổ sung Kali" className={INPUT_CLS} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <select value={plotId} onChange={(e) => setPlotId(e.target.value)} className={INPUT_CLS}>
            <option value="">-- Lô đất --</option>{plots.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select value={plantId} onChange={(e) => setPlantId(e.target.value)} className={INPUT_CLS}>
            <option value="">-- Vụ trồng --</option>{plants.map((pl) => <option key={pl.id} value={pl.id}>{pl.name}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <input type="number" step="0.1" min="0" placeholder="Số lượng" value={qty} onChange={(e) => setQty(e.target.value)} className={INPUT_CLS} />
          <select value={unit} onChange={(e) => setUnit(e.target.value)} className={INPUT_CLS}><option value="kg">kg</option><option value="lít">lít</option><option value="cây">cây</option></select>
          <input type="datetime-local" value={dateStr} onChange={(e) => setDateStr(e.target.value)} className={`${INPUT_CLS} text-xs`} />
        </div>
        <textarea rows={2} placeholder="Ghi chú kỹ thuật..." value={notes} onChange={(e) => setNotes(e.target.value)} className={INPUT_CLS} />
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100">Hủy</button>
          <button type="submit" disabled={busy} className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50">{busy ? "Đang lưu..." : editing ? "Cập nhật" : "Lưu nhật ký"}</button>
        </div>
      </form>
    </Shell>
  );
};

export const ApiSettingsModal: React.FC<{
  open: boolean; creds: ApiCredentials; onClose: () => void; onSave: (c: ApiCredentials) => void;
}> = ({ open, creds, onClose, onSave }) => {
  const [u, setU] = useState(creds.username);
  const [p, setP] = useState(creds.password);
  useEffect(() => { if (open) { setU(creds.username); setP(creds.password); } }, [open, creds]);
  if (!open) return null;
  return (
    <Shell title="Cấu hình xác thực farmOS API" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave({ username: u, password: p }); onClose(); }} className="p-6 space-y-4">
        <div><label className="block text-xs font-semibold text-slate-600 mb-1">Tài khoản</label><input value={u} onChange={(e) => setU(e.target.value)} className={INPUT_CLS} /></div>
        <div><label className="block text-xs font-semibold text-slate-600 mb-1">Mật khẩu</label><input type="password" value={p} onChange={(e) => setP(e.target.value)} className={INPUT_CLS} /></div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100">Đóng</button>
          <button type="submit" className="px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white">Lưu & Kết nối</button>
        </div>
      </form>
    </Shell>
  );
};
