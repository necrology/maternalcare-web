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
    <aside className={`flex flex-col bg-white border-r border-gray-200 transition-all duration-200 ${collapsed ? 'w-16' : 'w-64'}`}>
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center">
            <Icons.Heart size={18} className="text-white" />
          </div>
          {!collapsed && (
            <span className="font-bold text-gray-900 text-lg">MaternalCare</span>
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
              className={`flex items-center gap-3 mx-3 py-2.5 px-3 rounded-lg text-sm font-medium transition-colors mb-1
                ${isActive
                  ? 'bg-rose-50 text-rose-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
            >
              <item.icon className="flex-shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Collapse toggle */}
      <div className="p-3 border-t border-gray-200">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center gap-3 py-2 px-3 rounded-lg text-sm text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors"
        >
          {collapsed ? <Icons.ChevronRight size={16} /> : <Icons.ChevronLeft size={16} />}
          {!collapsed && <span>Tutup</span>}
        </button>
      </div>
    </aside>
  );
}
