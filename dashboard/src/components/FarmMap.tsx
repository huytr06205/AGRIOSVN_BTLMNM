import React, { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import { LayersControl, MapContainer, Marker, Polygon, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { LandPlot, PlantCrop, SensorNode } from "../types/farmos";
import { formatWktPolygon } from "../services/wktParser";

interface FarmMapProps {
  plots: LandPlot[];
  plants: PlantCrop[];
  sensors: SensorNode[];
  selectedPlotId: string | null;
  onSelectPlot: (plotId: string) => void;
  allowDraw?: boolean;
  onFinishDraw?: (wkt: string) => void;
  heightClass?: string;
}

const COLORS = ["#16a34a", "#0284c7", "#d97706", "#9333ea", "#059669", "#e11d48"];

const badgeIcon = (label: string, temp?: string) => L.divIcon({
  className: "agrios-map-badge",
  html: `<div style="display:inline-flex;align-items:center;gap:6px;background:rgba(15,23,42,0.88);color:#fff;padding:4px 9px;border-radius:999px;font-size:11px;font-weight:600;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.25);border:1px solid rgba(255,255,255,0.22)"><span style="width:7px;height:7px;border-radius:50%;background:#34d399"></span><span>${label.replace(/</g, "&lt;")}</span>${temp ? `<span style="color:#fde68a;font-weight:700">${temp}</span>` : ""}</div>`,
  iconSize: [140, 26], iconAnchor: [70, 13],
});

const vertexIcon = (i: number) => L.divIcon({
  className: "agrios-map-badge",
  html: `<div style="width:14px;height:14px;border-radius:50%;background:#f59e0b;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.4);color:#000;font-size:9px;display:flex;align-items:center;justify-content:center;font-weight:700">${i + 1}</div>`,
  iconSize: [14, 14], iconAnchor: [7, 7],
});

const MapFlyTo: React.FC<{ target?: [number, number] }> = ({ target }) => {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo(target, Math.max(map.getZoom(), 16), { duration: 0.6 });
  }, [map, target?.[0], target?.[1]]);
  return null;
};

const DrawCapture: React.FC<{ active: boolean; onAdd: (pt: [number, number]) => void }> = ({ active, onAdd }) => {
  useMapEvents({ click(e) { if (active) onAdd([e.latlng.lat, e.latlng.lng]); } });
  return null;
};

export const FarmMap: React.FC<FarmMapProps> = ({
  plots, plants, sensors, selectedPlotId, onSelectPlot, allowDraw = false, onFinishDraw, heightClass = "h-[460px]",
}) => {
  const [drawMode, setDrawMode] = useState(false);
  const [draft, setDraft] = useState<[number, number][]>([]);
  const activePlot = useMemo(() => plots.find((p) => p.id === selectedPlotId) ?? plots[0], [plots, selectedPlotId]);
  const center = useMemo<[number, number]>(() => activePlot?.center ?? [11.9404, 108.4583], [activePlot]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
      {allowDraw && (
        <div className="absolute top-3 left-14 z-[400] flex flex-wrap items-center gap-2">
          {!drawMode ? (
            <button type="button" onClick={() => { setDraft([]); setDrawMode(true); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-slate-800 text-xs font-semibold shadow-md border border-slate-200">
              <Pencil className="h-3.5 w-3.5 text-emerald-600" />Vẽ ranh giới lô mới
            </button>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/95 text-white text-xs shadow-lg">
              <span className="text-amber-300 font-medium">Chấm đỉnh ({draft.length}/3+)</span>
              {draft.length > 0 && (
                <button type="button" onClick={() => setDraft((p) => p.slice(0, -1))} className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 flex items-center gap-1">
                  <Trash2 className="h-3 w-3" />Lùi
                </button>
              )}
              <button type="button" disabled={draft.length < 3} onClick={() => { const w = formatWktPolygon(draft); setDrawMode(false); setDraft([]); onFinishDraw?.(w); }}
                className="px-2.5 py-0.5 rounded bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 font-semibold flex items-center gap-1">
                <Check className="h-3 w-3" />Lưu lô
              </button>
              <button type="button" onClick={() => { setDrawMode(false); setDraft([]); }} className="px-2 py-0.5 rounded bg-rose-500/80 hover:bg-rose-500 flex items-center gap-1">
                <X className="h-3 w-3" />Hủy
              </button>
            </div>
          )}
        </div>
      )}

      <MapContainer center={center} zoom={17} className={`w-full ${heightClass}`} scrollWheelZoom>
        <MapFlyTo target={activePlot?.center} />
        <DrawCapture active={drawMode} onAdd={(pt) => setDraft((p) => [...p, pt])} />
        <LayersControl position="topright">
          <LayersControl.BaseLayer checked name="Bản đồ OpenStreetMap">
            <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="Ảnh vệ tinh (Esri)">
            <TileLayer attribution="Tiles &copy; Esri" url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />
          </LayersControl.BaseLayer>
        </LayersControl>

        {plots.map((plot, idx) => {
          if (plot.polygon.length < 3) return null;
          const color = COLORS[idx % COLORS.length];
          const isSel = plot.id === selectedPlotId;
          const pPlants = plants.filter((p) => p.plotId === plot.id);
          const temp = sensors.find((s) => s.plotId === plot.id || s.plotName === plot.name)?.streams.find((st) => st.metric === "temperature")?.latestValue;
          return (
            <React.Fragment key={plot.id}>
              <Polygon
                positions={plot.polygon}
                pathOptions={{ color: isSel ? "#f59e0b" : color, weight: isSel ? 3.5 : 2, fillColor: color, fillOpacity: isSel ? 0.42 : 0.26 }}
                eventHandlers={{ click: () => { if (!drawMode) onSelectPlot(plot.id); } }}
              >
                <Tooltip sticky>
                  <div className="text-xs">
                    <div className="font-bold">{plot.name}</div>
                    <div>Diện tích: {plot.areaHa} ha</div>
                    <div>Cây: {pPlants.length ? pPlants.map((c) => c.plantTypeName).join(", ") : "Chưa xuống giống"}</div>
                  </div>
                </Tooltip>
              </Polygon>
              <Marker position={plot.center} icon={badgeIcon(plot.name.split(" - ")[0], temp != null ? `${temp}°C` : undefined)}
                eventHandlers={{ click: () => { if (!drawMode) onSelectPlot(plot.id); } }} />
            </React.Fragment>
          );
        })}

        {drawMode && draft.length >= 2 && (
          <Polyline positions={draft.length >= 3 ? [...draft, draft[0]] : draft} pathOptions={{ color: "#f59e0b", weight: 3, dashArray: "6 6" }} />
        )}
        {drawMode && draft.map((pt, i) => <Marker key={`d-${i}`} position={pt} icon={vertexIcon(i)} />)}
      </MapContainer>
    </div>
  );
};
