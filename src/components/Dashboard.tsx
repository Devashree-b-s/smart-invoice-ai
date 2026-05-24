/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { InvoiceRecord } from "../types";
import { ArrowRight, Eye, Layers, CheckCircle2, TrendingUp, Download, Inbox } from "lucide-react";
import { formatUploadedAt } from "../utils/date";

interface DashboardProps {
  invoices: InvoiceRecord[];
  onOpenInvoice: (id: string) => void;
  onNavigate: (page: string) => void;
  exportCount: number;
}

export default function Dashboard({ invoices, onOpenInvoice, onNavigate, exportCount }: DashboardProps) {
  // Compute Stats
  const list = invoices || [];
  const totalUploads = list.length;
  const processedCount = list.filter((inv) => inv && inv.status === "Completed").length;
  
  const avgAccuracy = totalUploads > 0
    ? (list.reduce((acc, inv) => acc + (inv?.confidenceScore || 0), 0) / totalUploads).toFixed(1)
    : "0.0";

  // Currency utility
  const formatCurrency = (val: any, currency: any) => {
    const symbol = currency === "USD" ? "$" : "₹";
    const num = typeof val === "number" ? val : parseFloat(val);
    if (isNaN(num)) return `${symbol}0.00`;
    return `${symbol}${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Get recent 5 invoices
  const recentInvoices = list.slice(0, 6);

  return (
    <div className="flex-1 p-6 overflow-y-auto space-y-6 bg-slate-50/50">
      {/* HERO SECTION */}
      <div className="relative rounded-xl border border-blue-100 bg-white p-6 overflow-hidden shadow-sm grid-bg">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-blue-50/40 to-transparent pointer-events-none" />
        
        <div className="max-w-xl relative z-10 space-y-3">
          <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50/50 text-blue-600 rounded-md border border-blue-100/60 text-[9px] font-bold uppercase tracking-wider">
            <Layers size={11} className="text-blue-500" />
            Structure-Preserving IDP
          </div>
          
          <h2 className="font-display text-2xl font-bold text-slate-800 tracking-tight leading-none">
            SmartInvoice <span className="text-blue-600">AI</span>
          </h2>
          
          <p className="text-slate-500 text-xs leading-relaxed max-w-lg">
            AI-powered invoice processing — extract text, tables, logos, signatures, and stamps while preserving original layout coordinates.
          </p>
          
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => onNavigate("upload")}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer group"
            >
              Start processing
              <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
            </button>
            <button
              onClick={() => onNavigate("history")}
              className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 rounded-lg text-xs font-semibold transition-all cursor-pointer"
            >
              View history
            </button>
          </div>
        </div>
      </div>

      {/* STATS MATRIX */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* TOTAL UPLOADS */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Uploads</span>
            <div className="text-xl font-bold text-slate-900">{totalUploads}</div>
          </div>
          <div className="w-8 h-8 bg-slate-50 border border-slate-200/60 rounded flex items-center justify-center text-slate-500 shrink-0">
            <Layers size={15} />
          </div>
        </div>

        {/* PROCESSED */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Processed</span>
            <div className="text-xl font-bold text-slate-900">{processedCount}</div>
          </div>
          <div className="w-8 h-8 bg-green-50 border border-green-100 rounded flex items-center justify-center text-green-600 shrink-0">
            <CheckCircle2 size={15} />
          </div>
        </div>

        {/* AVERAGE ACCURACY */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Avg. Accuracy</span>
            <div className="text-xl font-bold text-green-600">{avgAccuracy}%</div>
          </div>
          <div className="w-8 h-8 bg-blue-50 border border-blue-100 rounded flex items-center justify-center text-blue-600 shrink-0">
            <TrendingUp size={15} />
          </div>
        </div>

        {/* EXPORTS */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Exports</span>
            <div className="text-xl font-bold text-slate-900">{exportCount}</div>
          </div>
          <div className="w-8 h-8 bg-amber-50 border border-amber-100 rounded flex items-center justify-center text-amber-600 shrink-0">
            <Download size={15} />
          </div>
        </div>
      </div>

      {/* RECENT REPORTS */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div>
            <h3 className="font-display font-semibold text-slate-700 text-sm">Recent Reports</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">Latest invoices processed by our AI IDP pipelines</p>
          </div>
          <button
            onClick={() => onNavigate("history")}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
          >
            View all
          </button>
        </div>

        <div className="overflow-x-auto">
          {recentInvoices.length === 0 ? (
            <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
              <Inbox size={32} className="stroke-[1.5]" />
              <p className="text-sm font-medium">No reports processed yet</p>
              <button
                onClick={() => onNavigate("upload")}
                className="mt-2 text-xs font-semibold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors"
              >
                Upload Invoice
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/40 border-b border-slate-100 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-5">File</th>
                  <th className="py-3 px-5">Vendor</th>
                  <th className="py-3 px-5">Total</th>
                  <th className="py-3 px-5 text-center">Status</th>
                  <th className="py-3 px-5">Uploaded</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans text-slate-600">
                {recentInvoices.map((inv, idx) => (
                  <tr key={inv.id ? `${inv.id}-${idx}` : `dashboard-inv-${idx}`} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="py-3 px-5 font-medium text-slate-800 max-w-[200px] truncate" title={inv.fileName}>
                      {inv.fileName}
                    </td>
                    <td className="py-3 px-5">{inv.vendorName}</td>
                    <td className="py-3 px-5 font-mono font-medium text-slate-800">
                      {formatCurrency(inv.total, inv.currency)}
                    </td>
                    <td className="py-3 px-5 text-center">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                        <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                        Completed
                      </span>
                    </td>
                    <td className="py-3 px-5 text-slate-400">{formatUploadedAt(inv.uploadedAt)}</td>
                    <td className="py-3 px-5 text-right">
                      <button
                        onClick={() => onOpenInvoice(inv.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 group-hover:bg-blue-650 hover:bg-blue-700 border border-blue-100 group-hover:border-blue-650 rounded text-[10px] font-semibold text-blue-600 group-hover:text-white transition-all cursor-pointer"
                      >
                        <Eye size={12} />
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
