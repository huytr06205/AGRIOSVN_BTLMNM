import React from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MetricKey, SensorNode } from "../types/farmos";

const STYLE: Record<MetricKey, { color: string; id: string; domain: [number, number]; hi?: number; lo?: number }> = {
  temperature: { color: "#ea580c", id: "gTemp", domain: [10, 42], hi: 32 },
  soil_moisture: { color: "#0284c7", id: "gSoil", domain: [15, 100], lo: 40 },
  air_humidity: { color: "#16a34a", id: "gAir", domain: [20, 100], hi: 88 },
};

export const SensorCharts: React.FC<{ sensor?: SensorNode }> = ({ sensor }) => {
  if (!sensor) {
    return <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">Chưa có dữ liệu cảm biến cho lô đất này.</div>;
  }
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {sensor.streams.map((st) => {
        const cfg = STYLE[st.metric];
        const data = st.points.map((pt) => ({ time: new Date(pt.timestamp * 1000).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }), value: pt.value }));
        return (
          <div key={st.streamId} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">{st.label}</p>
                <p className="text-xl font-bold text-slate-900 mt-0.5">{st.latestValue !== null ? `${st.latestValue} ${st.unit}` : "--"}</p>
              </div>
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">{st.points.length} mẫu</span>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id={cfg.id} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={cfg.color} stopOpacity={0.32} />
                      <stop offset="95%" stopColor={cfg.color} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: "#64748b" }} minTickGap={24} />
                  <YAxis domain={cfg.domain} tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip formatter={(v: number) => [`${v} ${st.unit}`, st.label]} contentStyle={{ borderRadius: "10px", fontSize: "12px" }} />
                  {cfg.hi && <ReferenceLine y={cfg.hi} stroke="#dc2626" strokeDasharray="4 4" label={{ value: `Ngưỡng ${cfg.hi}${st.unit}`, position: "insideTopRight", fill: "#dc2626", fontSize: 10 }} />}
                  {cfg.lo && <ReferenceLine y={cfg.lo} stroke="#d97706" strokeDasharray="4 4" label={{ value: `Tối thiểu ${cfg.lo}${st.unit}`, position: "insideBottomRight", fill: "#d97706", fontSize: 10 }} />}
                  <Area type="monotone" dataKey="value" stroke={cfg.color} strokeWidth={2.2} fillOpacity={1} fill={`url(#${cfg.id})`} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        );
      })}
    </div>
  );
};
