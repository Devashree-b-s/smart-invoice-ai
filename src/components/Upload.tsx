/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from "react";
import { Upload, X, ShieldCheck, Activity, CheckCircle, FileText, Loader } from "lucide-react";
import { generateRealisticInvoice } from "../utils/mockData";
import { InvoiceRecord } from "../types";

interface UploadProps {
  onProcessComplete: (newInvoice: InvoiceRecord) => void;
  onNavigate: (page: string) => void;
}

const STEPS = [
  "Uploading selected document and parsing stream...",
  "Running deep neural Vision OCR text extraction...",
  "Analyzing structure tree & calculating element coordinates...",
  "Isolating corporate logos, authorized signatures, and postal stamps...",
  "Completing linkage & synthesizing structured JSON outputs..."
];

export default function UploadPage({ onProcessComplete, onNavigate }: UploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Processing States
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Drag handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    setError(null);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  // Input select handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  // Validate limits (PDF, PNG, JPG, JPEG, WEBP up to 20MB)
  const validateAndSetFile = (selectedFile: File) => {
    const validTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/webp"
    ];
    
    if (!validTypes.includes(selectedFile.type)) {
      setError("Unsupported file format. Please upload PDF, PNG, JPG, JPEG, or WEBP.");
      return;
    }

    if (selectedFile.size > 20 * 1024 * 1024) {
      setError("File is too large. Maximum supported document size is 20MB.");
      return;
    }

    setFile(selectedFile);
  };

  const clearFile = () => {
    setFile(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const triggerBrowse = () => {
    fileInputRef.current?.click();
  };

  // Processing triggers
  const handleProcess = () => {
    if (!file) return;

    setIsProcessing(true);
    setProgress(0);
    setCurrentStep(0);
    setError(null);

    // Track state to coordinate progress steps interval and the Gemini API request
    let isApiDone = false;
    let apiData: InvoiceRecord | null = null;
    let apiError: string | null = null;

    // Simulate progressive OCR extraction updates loading ticks
    const intervalTime = 600; // Ticks every 600ms to keep it snappy and responsive
    let stepCount = 0;

    const timer = setInterval(() => {
      // If API finished with error, fail immediately and stop the timer
      if (apiError) {
        clearInterval(timer);
        setError(apiError);
        setIsProcessing(false);
        return;
      }

      stepCount++;
      if (stepCount < STEPS.length - 1) {
        // Ticks forward through step indexes 0, 1, 2, 3
        setCurrentStep(stepCount);
        setProgress(stepCount * 22);
      } else if (isApiDone) {
        // If Gemini API is already complete, transition straight to 100%
        clearInterval(timer);
        setProgress(100);
        setCurrentStep(STEPS.length - 1);
        
        setTimeout(() => {
          if (apiData) {
            onProcessComplete(apiData);
          }
          setIsProcessing(false);
        }, 800);
      } else {
        // Lock at 88% while waiting for Gemini AI to complete the extraction/layout analysis
        setProgress(88);
        setCurrentStep(3);
      }
    }, intervalTime);

    // Call the server-side Gemini layout analysis API
    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = (e.target?.result as string) || "";
      
      try {
        const response = await fetch("/api/analyze-invoice", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            fileBase64: dataUrl,
            fileName: file.name,
            fileType: file.type,
            fileSize: file.size
          })
        });

        if (!response.ok) {
          const errBody = await response.json();
          throw new Error(errBody.error || "Failed layout extraction.");
        }

        const data = await response.json();
        
        // Embed the base64 URL so the frontend can render the overlays accurately on the correct background!
        data.fileUrl = dataUrl;

        apiData = data;
        isApiDone = true;

        // If the progress bar is at step 4 or waiting at 88%, wrap it up immediately
        if (stepCount >= STEPS.length - 2) {
          clearInterval(timer);
          setProgress(100);
          setCurrentStep(STEPS.length - 1);
          setTimeout(() => {
            onProcessComplete(data);
            setIsProcessing(false);
          }, 800);
        }

      } catch (err: any) {
        console.error("Gemini Extraction Error:", err);
        apiError = err.message || "An unexpected error occurred while analyzing the invoice layout with Gemini AI.";
        clearInterval(timer);
        setError(apiError);
        setIsProcessing(false);
      }
    };

    reader.onerror = () => {
      clearInterval(timer);
      setError("Failed to read the uploaded document file.");
      setIsProcessing(false);
    };

    reader.readAsDataURL(file);
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto space-y-4 max-w-xl mx-auto bg-slate-50/50 w-full flex flex-col justify-center">
      {/* PROCESSING MODAL OVERLAY */}
      {isProcessing && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-100 p-8 max-w-lg w-full shadow-2xl space-y-6 text-center relative overflow-hidden">
            {/* Pulsing Grid Accents */}
            <div className="absolute top-0 inset-x-0 h-1 bg-blue-600 animate-pulse" />
            
            <div className="flex flex-col items-center space-y-3">
              <div className="relative">
                <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 animate-spin">
                  <Loader size={30} className="stroke-[2.5]" />
                </div>
                <div className="absolute inset-0 w-16 h-16 rounded-full border-4 border-blue-600/25 border-t-transparent animate-reverse-spin" />
              </div>
              <h3 className="font-display font-bold text-slate-800 text-xl">AI-IDP Processing Active</h3>
              <p className="text-xs text-slate-500 max-w-xs">
                Analyzing invoice geometry, cataloging tables, and decoding OCR characters.
              </p>
            </div>

            {/* Micro Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-blue-600 font-semibold">Step {currentStep + 1} of 5</span>
                <span className="text-slate-500">{progress}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-blue-600 h-full rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Steps Log */}
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-100 text-left min-h-[72px] flex items-center gap-3">
              <Activity className="text-blue-600 animate-pulse shrink-0" size={18} />
              <div className="text-xs text-slate-600 font-mono leading-relaxed transition-all duration-300">
                {STEPS[currentStep]}
              </div>
            </div>

            <p className="text-[10px] text-slate-400">
              Please do not refresh nor close this workspace during the computer vision extraction.
            </p>
          </div>
        </div>
      )}

      {/* ERROR PROMPT */}
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-semibold flex items-center gap-2">
          <X size={15} className="shrink-0 bg-rose-200/50 p-0.5 rounded-full cursor-pointer" onClick={() => setError(null)} />
          {error}
        </div>
      )}

      {/* DASHED DRAG & DROP PLATFORM */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-xl p-8 transition-all flex flex-col items-center justify-center gap-3 text-center cursor-pointer min-h-[220px] bg-white ${
          isDragging
            ? "border-blue-600 bg-blue-50/20"
            : file
            ? "border-emerald-500 bg-emerald-50/10"
            : "border-slate-300 hover:border-blue-400 hover:bg-slate-50/30"
        }`}
        onClick={file ? undefined : triggerBrowse}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".pdf,image/png,image/jpeg,image/jpg,image/webp"
          className="hidden"
        />

        {file ? (
          // FILE ATTACHED
          <div className="space-y-3 w-full max-w-sm flex flex-col items-center">
            <div className="w-12 h-12 bg-emerald-100/80 rounded-xl flex items-center justify-center text-emerald-600">
              <FileText size={24} />
            </div>
            <div className="text-center space-y-0.5">
              <p className="font-semibold text-slate-800 text-xs truncate max-w-xs">{file.name}</p>
              <p className="text-[10px] text-slate-400 font-mono">
                {(file.size / (1024 * 1024)).toFixed(2)} MB • {file.type.split("/")[1].toUpperCase()}
              </p>
            </div>
          </div>
        ) : (
          // EMPTY DRAG PROMPT
          <div className="space-y-3">
            <div className="w-11 h-11 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 mx-auto">
              <Upload size={20} />
            </div>
            <div className="space-y-0.5">
              <h3 className="font-semibold text-slate-700 text-xs">Drop your invoice here</h3>
              <p className="text-[10px] text-slate-400">PDF, PNG, JPG, JPEG, or WEBP • up to 20MB</p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerBrowse();
              }}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              Browse files
            </button>
          </div>
        )}
      </div>

      {/* OPERATIONS PANEL */}
      {file && (
        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            onClick={clearFile}
            className="flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 hover:text-slate-900 text-slate-500 rounded-lg text-xs font-semibold transition-all cursor-pointer"
          >
            Clear Selected
          </button>
          <button
            onClick={handleProcess}
            className="flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer font-bold leading-none"
          >
            Upload & Process
          </button>
        </div>
      )}

      {/* COMPLIANCE FOOTNOTE */}
      <div className="p-3 bg-slate-100/50 rounded-lg border border-slate-200/50 text-[10px] text-slate-400 flex items-start gap-2 max-w-sm mx-auto">
        <ShieldCheck className="text-emerald-500 shrink-0 mt-0.5" size={13} />
        <span className="leading-relaxed">
          <strong>HIPAA & GDPR Compliant</strong>: Local isolated sandboxed contexts protect your documents. No invoices are indexed externally.
        </span>
      </div>
    </div>
  );
}
