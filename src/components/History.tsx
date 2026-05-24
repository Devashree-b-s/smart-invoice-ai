/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { InvoiceRecord } from "../types";
import { Search, Trash2, Eye, Inbox, FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { formatUploadedAt } from "../utils/date";

interface HistoryProps {
  invoices: InvoiceRecord[];
  onOpenInvoice: (id: string) => void;
  onDeleteInvoice: (id: string) => void;
  onNavigate: (page: string) => void;
}

export default function History({ invoices, onOpenInvoice, onDeleteInvoice, onNavigate }: HistoryProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPageNum, setCurrentPageNum] = useState(1);
  const itemsPerPage = 8;

  // Filter based on Search Term
  const filteredInvoices = invoices.filter((inv) => {
    const term = searchTerm.toLowerCase();
    return (
      inv.fileName.toLowerCase().includes(term) ||
      inv.vendorName.toLowerCase().includes(term) ||
      inv.invoiceNumber.toLowerCase().includes(term) ||
      inv.customerName.toLowerCase().includes(term)
    );
  });

  // Pagination index slicing
  const startIndex = (currentPageNum - 1) * itemsPerPage;
  const paginatedInvoices = filteredInvoices.slice(startIndex, startIndex + itemsPerPage);
  const totalPages = Math.ceil(filteredInvoices.length / itemsPerPage);

  // Confidence indicators
  const getConfidenceLevel = (score: number) => {
    if (score >= 90) return "bg-blue-50 text-blue-700 border-blue-100";
    if (score >= 82) return "bg-emerald-50 text-emerald-700 border-emerald-100";
    return "bg-amber-50 text-amber-700 border-amber-100";
  };

  const formatCurrency = (val: any, currency: any) => {
    const symbol = currency === "USD" ? "$" : "₹";
    const num = typeof val === "number" ? val : parseFloat(val);
    if (isNaN(num)) return `${symbol}0.00`;
    return `${symbol}${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Safe delete handler with confirmation layout helper
  const handleDelete = (e: React.MouseEvent, id: string, name: string) => {
    e.stopPropagation(); // Stop row click propagation
    if (confirm(`Do you want to permanently remove "${name}" from your SmartInvoice history?`)) {
      onDeleteInvoice(id);
      // Adjust current page if we deleted the last item on current page
      if (paginatedInvoices.length === 1 && currentPageNum > 1) {
        setCurrentPageNum(currentPageNum - 1);
      }
    }
  };  return (
    <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-slate-50/50">
      
      {/* FILTER SEARCH PANEL */}
      <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-3xs">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
          <input
            type="text"
            placeholder="Search matching invoices by filename, vendor name, key fields..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPageNum(1); // Reset page on filter
            }}
            className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white pl-9 pr-4 py-2 rounded-lg text-xs font-medium text-slate-700 placeholder-slate-400 outline-none transition-all"
          />
        </div>
      </div>

      {/* HISTORIC TABULAR DESK */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-3xs overflow-hidden flex flex-col justify-between min-h-[400px]">
        <div className="overflow-x-auto">
          {paginatedInvoices.length === 0 ? (
            // EMPTY STATE PROMPT
            <div className="p-16 text-center flex flex-col items-center justify-center gap-2">
              <Inbox size={32} className="text-slate-300 stroke-[1.5]" />
              <h3 className="font-display font-semibold text-slate-700 text-sm mt-2">
                {searchTerm ? "No matching invoice records" : "No processed records yet"}
              </h3>
              <p className="text-xs text-slate-400 max-w-xs mt-1">
                {searchTerm 
                  ? "Try double checking the spelling or searching with simpler initials." 
                  : "All files you process will be persistently cataloged right in this terminal panel."
                }
              </p>
              {!searchTerm && (
                <button
                  onClick={() => onNavigate("upload")}
                  className="mt-4 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  Upload Invoice
                </button>
              )}
            </div>
          ) : (
            // REAL TABULAR CORPUS
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-5">File</th>
                  <th className="py-3 px-5">Vendor</th>
                  <th className="py-3 px-5">Total</th>
                  <th className="py-3 px-5">Confidence</th>
                  <th className="py-3 px-5 text-center">Status</th>
                  <th className="py-3 px-5">Uploaded</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-650">
                {paginatedInvoices.map((inv, idx) => (
                  <tr 
                    key={inv.id ? `${inv.id}-${idx}` : `history-inv-${idx}`} 
                    onClick={() => onOpenInvoice(inv.id)}
                    className="hover:bg-slate-50/30 transition-colors group cursor-pointer"
                  >
                    <td className="py-3 px-5 font-semibold text-slate-800 max-w-[200px] truncate" title={inv.fileName}>
                      <div className="flex items-center gap-1.5">
                        <FileText size={13} className="text-slate-400 group-hover:text-blue-500 transition-colors" />
                        <span className="truncate">{inv.fileName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-5 font-medium text-slate-700">{inv.vendorName}</td>
                    <td className="py-3 px-5 font-mono font-bold text-slate-800">
                      {formatCurrency(inv.total, inv.currency)}
                    </td>
                    <td className="py-3 px-5">
                      <span className={`inline-block px-2 py-0.5 text-[10px] font-semibold border rounded-md ${getConfidenceLevel(inv.confidenceScore)}`}>
                        {inv.confidenceScore}%
                      </span>
                    </td>
                    <td className="py-3 px-5 text-center">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100/60">
                        <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                        Completed
                      </span>
                    </td>
                    <td className="py-3 px-5 text-slate-400">{formatUploadedAt(inv.uploadedAt)}</td>
                    <td className="py-3 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onOpenInvoice(inv.id)}
                          className="p-1 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded transition-colors cursor-pointer"
                          title="Open Extracted Details"
                        >
                          <Eye size={13} />
                        </button>
                        <button
                          onClick={(e) => handleDelete(e, inv.id, inv.fileName)}
                          className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                          title="Remove Invoice Record"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* PAGINATION PANEL FOOTER */}
        {filteredInvoices.length > itemsPerPage && (
          <div className="p-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 bg-slate-50/30">
            <div>
              Showing <span className="font-bold text-slate-700">{startIndex + 1}</span> to{" "}
              <span className="font-bold text-slate-700">
                {Math.min(startIndex + itemsPerPage, filteredInvoices.length)}
              </span>{" "}
              of <span className="font-bold text-slate-700">{filteredInvoices.length}</span> total reports
            </div>
            
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPageNum(Math.max(1, currentPageNum - 1))}
                disabled={currentPageNum === 1}
                className="p-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-505 disabled:opacity-50 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <ChevronLeft size={12} />
              </button>
              <span className="font-mono">Page {currentPageNum} of {totalPages}</span>
              <button
                onClick={() => setCurrentPageNum(Math.min(totalPages, currentPageNum + 1))}
                disabled={currentPageNum === totalPages}
                className="p-1 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-505 disabled:opacity-50 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <ChevronRight size={12} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
