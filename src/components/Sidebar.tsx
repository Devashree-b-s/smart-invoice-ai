/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { LayoutDashboard, FileUp, History, FileText } from "lucide-react";

interface SidebarProps {
  currentPage: string;
  setCurrentPage: (page: string) => void;
}

export default function Sidebar({ currentPage, setCurrentPage }: SidebarProps) {
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "upload", label: "Upload", icon: FileUp },
    { id: "history", label: "History", icon: History }
  ];

  return (
    <aside className="w-60 bg-slate-900 border-r border-slate-800 text-slate-300 flex flex-col justify-between h-screen sticky top-0 shrink-0">
      <div className="flex flex-col">
        {/* LOGO SECTION */}
        <div className="p-5 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white shrink-0">
              <FileText size={16} className="stroke-[2.5]" />
            </div>
            <div>
              <h1 className="font-display font-semibold text-base text-white tracking-tight leading-none">SmartInvoice AI</h1>
              <p className="text-[10px] uppercase tracking-wider font-semibold text-blue-400 mt-1">IDP Platform v4.2</p>
            </div>
          </div>
        </div>

        {/* NAVIGATION LINKS */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                onClick={() => setCurrentPage(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded text-xs font-medium transition-colors cursor-pointer text-left ${
                  isActive
                    ? "bg-blue-600/10 text-blue-400 font-medium"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon size={14} className={isActive ? "text-blue-400" : "text-slate-400"} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
