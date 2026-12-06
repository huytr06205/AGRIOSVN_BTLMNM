import React from "react";
import { Activity, BookOpenText, ExternalLink, LayoutDashboard, MapPin, RefreshCw, Settings, ShieldCheck, Sprout, User, Wifi, WifiOff } from "lucide-react";
import { ConnectionMode } from "../types/farmos";

export type NavTab = "overview" | "map" | "crops" | "logs" | "sensors";

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  mode: ConnectionMode;
  isAdmin: boolean;
  alertCount: number;
  pendingLogCount: number;
  loading: boolean;
  onRefresh: () => void;
  onOpenSettings: () => void;
}

const NAV: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview", label: "Tổng quan", icon: LayoutDashboard },
  { id: "map", label: "Bản đồ lô đất", icon: MapPin },
  { id: "crops", label: "Cây trồng & Mùa vụ", icon: Sprout },
  { id: "logs", label: "Nhật ký canh tác", icon: BookOpenText },
  { id: "sensors", label: "Cảm biến IoT", icon: Activity },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab, onSelectTab, mode, isAdmin, alertCount, pendingLogCount, loading, onRefresh, onOpenSettings,
}) => (
  <aside className="w-64 shrink-0 bg-emerald-950 text-emerald-50 flex flex-col border-r border-emerald-900">
    <div className="p-5 border-b border-emerald-900/80 space-y-3">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <Sprout className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="font-bold text-lg tracking-tight text-white">AgriOS VN</h1>
          <p className="text-xs text-emerald-300/80">Nền tảng farmOS 3.x</p>
        </div>
      </div>
      <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border ${isAdmin ? "bg-amber-500/20 border-amber-400/40 text-amber-200" : "bg-emerald-900/70 border-emerald-700/60 text-emerald-200"}`}>
        {isAdmin ? <ShieldCheck className="h-3.5 w-3.5 text-amber-300" /> : <User className="h-3.5 w-3.5 text-emerald-300" />}
        {isAdmin ? "Quản trị viên (:8080)" : "Người dùng (:3000)"}
      </div>
    </div>

    <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
      {NAV.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onSelectTab(id)}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${activeTab === id ? "bg-emerald-600 text-white shadow-sm" : "text-emerald-100/80 hover:bg-emerald-900/70 hover:text-white"}`}
        >
          <span className="flex items-center gap-3"><Icon className="h-4 w-4 shrink-0" />{label}</span>
          {id === "sensors" && alertCount > 0 && <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-rose-500 text-white">{alertCount}</span>}
          {id === "logs" && pendingLogCount > 0 && <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-500/90 text-slate-950">{pendingLogCount}</span>}
        </button>
      ))}
    </nav>

    <div className="p-4 border-t border-emerald-900/80 space-y-2.5 bg-emerald-950/60">
      <div className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs border ${mode === "live" ? "bg-emerald-900/60 border-emerald-700/60 text-emerald-200" : "bg-amber-950/60 border-amber-700/50 text-amber-200"}`}>
        <span className="flex items-center gap-2 font-medium">
          {mode === "live" ? <><Wifi className="h-3.5 w-3.5 text-emerald-400" />farmOS Live API</> : <><WifiOff className="h-3.5 w-3.5 text-amber-400" />Demo cục bộ</>}
        </span>
        <button onClick={onRefresh} title="Đồng bộ lại" className="p-1 rounded-lg hover:bg-white/10">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>
      {isAdmin && (
        <div className="grid grid-cols-2 gap-2">
          <button onClick={onOpenSettings} className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium bg-emerald-900/70 hover:bg-emerald-800 text-emerald-100">
            <Settings className="h-3.5 w-3.5" />Cấu hình API
          </button>
          <a href="/user/login" target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium bg-emerald-900/70 hover:bg-emerald-800 text-emerald-100">
            <ExternalLink className="h-3.5 w-3.5" />farmOS Core
          </a>
        </div>
      )}
    </div>
  </aside>
);
