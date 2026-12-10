'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icons } from '@/components/common/SvgIcons';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: Icons.Dashboard },
  { href: '/pasien', label: 'Data Pasien', icon: Icons.Users },
  { href: '/monitoring', label: 'Monitoring ANC', icon: Icons.Activity },
  { href: '/laporan', label: 'Laporan', icon: Icons.BarChart },
  { href: '/profile', label: 'Pengaturan', icon: Icons.Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside className={`flex flex-col bg-white border-r border-slate-200 transition-all duration-200 ${collapsed ? 'w-16' : 'w-64'}`}>
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
            <Icons.HeartPulse size={20} className="text-white" />
          </div>
          {!collapsed && (
            <div>
              <span className="font-extrabold text-slate-900 text-sm tracking-tight block leading-tight">MaternalCare</span>
              <span className="text-[10px] text-slate-400 font-medium">Monitoring TTV</span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 mx-3 py-2.5 px-3 rounded-xl text-sm font-semibold transition-colors mb-1
                ${isActive
                  ? 'bg-teal-50 text-teal-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
            >
              <item.icon className="flex-shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Collapse toggle */}
      <div className="p-3 border-t border-slate-200">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center gap-3 py-2 px-3 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
        >
          {collapsed ? <Icons.ChevronRight size={16} /> : <Icons.ChevronLeft size={16} />}
          {!collapsed && <span>Perkecil</span>}
        </button>
      </div>
    </aside>
  );
}
