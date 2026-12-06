import React, { useState } from "react";
import { AlertTriangle, CloudRain, Flame, Pause, Play, Send, Sun, Wind } from "lucide-react";
import { IotAlert, IotScenario, IotStatus, SensorNode } from "../types/farmos";
import { SensorCharts } from "../components/SensorCharts";

interface SensorsPageProps {
  sensors: SensorNode[]; alerts: IotAlert[]; iotStatus: IotStatus; isAdmin: boolean;
  onChangeScenario: (s: IotScenario) => void; onToggleRunning: () => void; onPushNow: () => void;
}

const SCENARIOS: { id: IotScenario; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "normal", label: "Bình thường", icon: Wind },
  { id: "drought", label: "Khô hạn", icon: Sun },
  { id: "heatwave", label: "Nắng nóng", icon: Flame },
  { id: "heavy_rain", label: "Mưa lớn", icon: CloudRain },
];

export const SensorsPage: React.FC<SensorsPageProps> = ({
  sensors, alerts, iotStatus, isAdmin, onChangeScenario, onToggleRunning, onPushNow,
}) => {
  const [selectedId, setSelectedId] = useState(sensors[0]?.sensorId ?? "");
  const active = sensors.find((s) => s.sensorId === selectedId) ?? sensors[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Giám sát Cảm biến IoT & Data Streams</h2>
          <p className="text-sm text-slate-500">
            Dữ liệu thời gian thực đẩy qua <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">/api/data_stream/&#123;uuid&#125;/data</code> • Đã đồng bộ {iotStatus.totalPushed} mẫu
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={onPushNow} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-sm">
              <Send className="h-3.5 w-3.5" />Gửi mẫu ngay
            </button>
            <button onClick={onToggleRunning} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm ${iotStatus.running ? "bg-amber-500 hover:bg-amber-600 text-slate-950" : "bg-emerald-600 hover:bg-emerald-700 text-white"}`}>
              {iotStatus.running ? <><Pause className="h-3.5 w-3.5" />Tạm dừng giả lập</> : <><Play className="h-3.5 w-3.5" />Tiếp tục giả lập</>}
            </button>
          </div>
        )}
      </div>

      {isAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Điều khiển kịch bản thời tiết (Quản trị)</p>
            <p className="text-xs text-slate-500 mt-0.5">Kiểm thử cảnh báo ngưỡng nông học theo thời gian thực</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {SCENARIOS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => onChangeScenario(id)} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${iotStatus.scenario === id ? "bg-emerald-600 text-white shadow-sm" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
                <Icon className="h-3.5 w-3.5" />{label}
              </button>
            ))}
          </div>
        </div>
      )}

      {alerts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {alerts.map((a) => (
            <div key={a.id} className={`flex items-start gap-3 p-4 rounded-2xl border ${a.severity === "critical" ? "bg-rose-50 border-rose-200 text-rose-950" : "bg-amber-50 border-amber-200 text-amber-950"}`}>
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1"><p className="font-bold text-sm">{a.plotName} — {a.value}{a.unit}</p><p>{a.message}</p></div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {sensors.map((s) => (
          <button key={s.sensorId} onClick={() => setSelectedId(s.sensorId)} className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${active?.sensorId === s.sensorId ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`}>
            {s.plotName}
          </button>
        ))}
      </div>

      <SensorCharts sensor={active} />
    </div>
  );
};
