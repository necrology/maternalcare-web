import Link from "next/link";
import { HeartPulse, Activity, ClipboardList, UserCircle2 } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-900 tracking-tight">MaternalCare Monitor</h1>
              <p className="text-xs text-slate-500 font-medium">Dashboard Pemantauan TTV Ibu Hamil</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Live Sync
            </span>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6">
          {[
            { label: "Total Pasien", value: "128", icon: Activity, color: "teal", subLabel: "ibu hamil aktif" },
            { label: "Normal", value: "98", icon: Activity, color: "emerald", subLabel: "tanpa komplikasi" },
            { label: "Waspada", value: "22", icon: Activity, color: "amber", subLabel: "perlu monitoring" },
            { label: "Merah/Bahaya", value: "8", icon: Activity, color: "rose", subLabel: "rujukan segera" },
          ].map((kpi) => (
            <button key={kpi.label} className={`text-left bg-white p-4 rounded-2xl border-2 ${kpi.color === 'teal' ? 'border-teal-500 shadow-sm' : 'border-slate-200'} hover:shadow transition`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">{kpi.label}</span>
                <div className={`w-8 h-8 rounded-xl bg-${kpi.color}-50 text-${kpi.color}-600 flex items-center justify-center`}>
                  <kpi.icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-slate-900">{kpi.value}</span>
                <span className="text-xs text-slate-400 font-medium">{kpi.subLabel}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link href="/dashboard" className="block p-6 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition scale-press">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-teal-50 flex items-center justify-center text-teal-600">
                <Activity className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-extrabold text-slate-800">Dashboard</h2>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">Ringkasan data pasien dan monitoring TTV terkini</p>
          </Link>

          <Link href="/pasien" className="block p-6 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition scale-press">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-teal-50 flex items-center justify-center text-teal-600">
                <UserCircle2 className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-extrabold text-slate-800">Data Pasien</h2>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">Kelola data ibu hamil dan rekam medis lengkap</p>
          </Link>

          <Link href="/monitoring" className="block p-6 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition scale-press">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-teal-50 flex items-center justify-center text-teal-600">
                <ClipboardList className="w-5 h-5" />
              </div>
              <h2 className="text-sm font-extrabold text-slate-800">Monitoring ANC</h2>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">Tracking tanda vital dan jadwal pemeriksaan rutin</p>
          </Link>
        </div>
      </div>
    </main>
  );
}
