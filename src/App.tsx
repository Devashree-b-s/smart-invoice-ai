/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import UploadPage from "./components/Upload";
import Results from "./components/Results";
import History from "./components/History";
import { sampleInvoices } from "./utils/mockData";
import { InvoiceRecord } from "./types";

export default function App() {
  const [currentPage, setCurrentPage] = useState<string>("dashboard");
  const [previousPage, setPreviousPage] = useState<string>("dashboard");
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);

  // Load invoices registry from localStorage, fallback to initial sample data matching screenshots
  const [invoices, setInvoices] = useState<InvoiceRecord[]>(() => {
    const cached = localStorage.getItem("smart_invoices_registry");
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {
        console.error("Error reading cached registry:", e);
      }
    }
    // Set initially
    localStorage.setItem("smart_invoices_registry", JSON.stringify(sampleInvoices));
    return sampleInvoices;
  });

  // Track export statistic increments persistent in localStorage
  const [exportCount, setExportCount] = useState<number>(() => {
    const cached = localStorage.getItem("smart_invoices_exports_count");
    if (cached) {
      const parsed = parseInt(cached, 10);
      return isNaN(parsed) ? 2 : parsed;
    }
    return 2; // Initial state value seen in screenshots count
  });

  // Save changes to invoice state to localStorage automatically
  const saveInvoices = (list: InvoiceRecord[]) => {
    setInvoices(list);
    localStorage.setItem("smart_invoices_registry", JSON.stringify(list));
  };

  const handleProcessComplete = (newInvoice: InvoiceRecord) => {
    const updated = [newInvoice, ...invoices];
    saveInvoices(updated);
    setSelectedInvoiceId(newInvoice.id);
    setPreviousPage("upload");
    setCurrentPage("results");
  };

  const handleDeleteInvoice = (id: string) => {
    const updated = invoices.filter((inv) => inv.id !== id);
    saveInvoices(updated);
    if (selectedInvoiceId === id) {
      setSelectedInvoiceId(null);
    }
  };

  const handleIncrementExport = () => {
    const newCount = exportCount + 1;
    setExportCount(newCount);
    localStorage.setItem("smart_invoices_exports_count", newCount.toString());
  };

  const handleOpenInvoice = (id: string) => {
    setSelectedInvoiceId(id);
    setPreviousPage(currentPage);
    setCurrentPage("results");
  };

  const handleUpdateInvoice = (updatedInvoice: InvoiceRecord) => {
    const updated = invoices.map((inv) => inv.id === updatedInvoice.id ? updatedInvoice : inv);
    saveInvoices(updated);
  };

  const handleNavigate = (page: string) => {
    setCurrentPage(page);
    setSelectedInvoiceId(null);
  };

  // Safe fetch selected invoice object
  const activeInvoice = invoices.find((inv) => inv.id === selectedInvoiceId);

  const getHeaderInfo = () => {
    switch (currentPage) {
      case "dashboard":
        return {
          title: "Processing Workspace",
          badge: "AI Model v4.2 Active",
          badgeClass: "bg-green-100 text-green-700 border-green-200"
        };
      case "upload":
        return {
          title: "Document Upload Ingress",
          badge: "20MB Max Payload",
          badgeClass: "bg-blue-50 text-blue-700 border-blue-200"
        };
      case "history":
        return {
          title: "Invoice Archives",
          badge: "Local Storage State",
          badgeClass: "bg-slate-100 text-slate-700 border-slate-200"
        };
      case "results":
        return {
          title: `Layout Visualization: ${activeInvoice?.fileName || "Analysis Core"}`,
          badge: `Accuracy: ${activeInvoice?.confidenceScore || 95}%`,
          badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200"
        };
      default:
        return {
          title: "Workspace Terminal",
          badge: "Online",
          badgeClass: "bg-green-100 text-green-700 border-green-200"
        };
    }
  };

  const headerInfo = getHeaderInfo();

  return (
    <div className="flex bg-slate-50 min-h-screen text-slate-700 font-sans antialiased selection:bg-blue-100/50">
      
      {/* PERSISTENT SIDEBAR NAVIGATION */}
      <Sidebar 
        currentPage={currentPage === "results" ? previousPage : currentPage} 
        setCurrentPage={handleNavigate} 
      />

      {/* CORE WORKSPACE CHASSIS */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* HIGH DENSITY THEME HEADER */}
        <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 z-10 shadow-3xs">
          <div className="flex items-center gap-3">
            <h2 className="text-slate-800 font-bold text-sm tracking-tight">{headerInfo.title}</h2>
          </div>
          <div className="flex items-center gap-2">
            {currentPage !== "upload" && (
              <button 
                onClick={() => handleNavigate("upload")}
                className="px-3 py-1.5 text-xs bg-blue-600 text-white rounded font-bold hover:bg-blue-700 cursor-pointer shadow-sm transition-all"
              >
                + New Batch
              </button>
            )}
            {currentPage !== "dashboard" && (
              <button 
                onClick={() => handleNavigate("dashboard")}
                className="px-3 py-1.5 text-xs border border-slate-200 rounded font-bold text-slate-600 hover:bg-slate-50 cursor-pointer transition-all"
              >
                Dashboard
              </button>
            )}
          </div>
        </header>

        {/* CONTAINER WORK AREA */}
        <div className="flex-1 overflow-y-auto bg-slate-50/50 flex flex-col min-h-0">
          {currentPage === "dashboard" && (
            <Dashboard 
              invoices={invoices} 
              onOpenInvoice={handleOpenInvoice} 
              onNavigate={handleNavigate} 
              exportCount={exportCount}
            />
          )}

          {currentPage === "upload" && (
            <UploadPage 
              onProcessComplete={handleProcessComplete} 
              onNavigate={handleNavigate} 
            />
          )}

          {currentPage === "history" && (
            <History 
              invoices={invoices} 
              onOpenInvoice={handleOpenInvoice} 
              onDeleteInvoice={handleDeleteInvoice} 
              onNavigate={handleNavigate}
            />
          )}

          {currentPage === "results" && activeInvoice ? (
            <Results 
              invoice={activeInvoice} 
              onBack={() => setCurrentPage(previousPage)} 
              onIncrementExport={handleIncrementExport}
              onUpdateInvoice={handleUpdateInvoice}
            />
          ) : currentPage === "results" ? (
            <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 text-slate-400 gap-3 p-8">
              <p className="text-sm font-semibold">Inferred Invoice Report is no longer available</p>
              <button
                onClick={() => setCurrentPage("dashboard")}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Go Home
              </button>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
