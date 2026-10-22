import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Upload,
  Database,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Loader2,
  AlertTriangle,
  ChevronDown,
  FileSpreadsheet,
  Trash2,
  Sparkles,
  Layers,
  Activity
} from 'lucide-react'
import {
  peekCsvHeaders,
  uploadDataset,
  fetchActiveDataset,
  resetDataset,
  ActiveDatasetInfo
} from '../services/api'
import { playTactileClick } from '../services/sound'

interface DatasetUploadPanelProps {
  onDatasetChange?: () => void
}

export const DatasetUploadPanel: React.FC<DatasetUploadPanelProps> = ({ onDatasetChange }) => {
  const [activeDataset, setActiveDataset] = useState<ActiveDatasetInfo | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [columns, setColumns] = useState<string[]>([])
  const [targetColumn, setTargetColumn] = useState<string>('')
  const [peekLoading, setPeekLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadPct, setUploadPct] = useState(0)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [resetting, setResetting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchActiveDataset()
      .then(setActiveDataset)
      .catch(() => setActiveDataset(null))
  }, [])

  const handleFileSelect = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setErrorMsg('Only standard CSV (.csv) files are supported.')
      return
    }
    playTactileClick('button')
    setErrorMsg(null)
    setSuccessMsg(null)
    setSelectedFile(file)
    setColumns([])
    setTargetColumn('')
    setPeekLoading(true)
    try {
      const res = await peekCsvHeaders(file)
      const cols = Array.isArray(res?.columns) ? res.columns : []
      setColumns(cols)
      setTargetColumn(cols.length > 0 ? cols[cols.length - 1] : '')
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to parse CSV headers.')
    } finally {
      setPeekLoading(false)
    }
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFileSelect(file)
  }, [handleFileSelect])

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileSelect(file)
  }

  const handleUpload = async () => {
    if (!selectedFile || !targetColumn) return
    playTactileClick('heavy')
    setUploading(true)
    setUploadPct(0)
    setErrorMsg(null)
    setSuccessMsg(null)
    try {
      const result = await uploadDataset(selectedFile, targetColumn, setUploadPct)
      if (result && result.dataset) {
        setActiveDataset(result.dataset as ActiveDatasetInfo)
        setSuccessMsg(result.message || 'Dataset mounted and activated platform-wide!')
        setSelectedFile(null)
        setColumns([])
        setTargetColumn('')
        if (fileInputRef.current) fileInputRef.current.value = ''
        onDatasetChange?.()
      } else {
        throw new Error('Invalid dataset response')
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Upload failed. Check format and column headers.')
    } finally {
      setUploading(false)
    }
  }

  const handleReset = async () => {
    playTactileClick('switch')
    setResetting(true)
    setErrorMsg(null)
    setSuccessMsg(null)
    try {
      await resetDataset()
      setActiveDataset(null)
      setSelectedFile(null)
      setColumns([])
      setTargetColumn('')
      setSuccessMsg('Reset complete: Platform restored to built-in Wisconsin Breast Cancer dataset.')
      onDatasetChange?.()
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to reset dataset.')
    } finally {
      setResetting(false)
    }
  }

  const isCustom = activeDataset?.source === 'user_upload'

  return (
    <section className="glass-panel p-6 sm:p-7 space-y-6 relative overflow-hidden">
      {/* Background ambient glow */}
      <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

      {/* Panel Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-purple-500/20 border border-cyan-500/30 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.2)]">
            <FileSpreadsheet className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-base text-white tracking-wide">
                Dataset Ingestion & Machine Telemetry Port
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950/70 border border-cyan-500/40 text-cyan-300 font-semibold">
                CSV ENGINE
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Hot-swap custom classification datasets for Quantum QAOA feature selection &amp; Federated training
            </p>
          </div>
        </div>

        {/* Current State Indicator */}
        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08]">
          <span className={`w-2.5 h-2.5 rounded-full ${isCustom ? 'bg-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.7)] animate-pulse' : 'bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.7)]'}`} />
          <span className="text-xs font-mono font-medium text-slate-200">
            {isCustom ? 'Custom CSV Active' : 'Starter Dataset Active'}
          </span>
        </div>
      </div>

      {/* Active Dataset Inspection Glass Card */}
      <div className="glass-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
          <div className="flex items-center gap-2">
            <span className="text-cyan-400 text-xs font-mono font-semibold flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> MOUNTED REGISTRY:
            </span>
            <span className="font-mono text-xs font-bold text-white bg-white/[0.05] px-2.5 py-1 rounded-md border border-white/[0.08]">
              {activeDataset?.filename || 'Wisconsin Diagnostic Breast Cancer (sklearn 569x30)'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isCustom && (
              <button
                onClick={handleReset}
                disabled={resetting}
                className="btn-glass px-3 py-1.5 text-xs font-mono text-rose-300 hover:text-rose-100 flex items-center gap-1.5 cursor-pointer"
                title="Restore default starter dataset"
              >
                {resetting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                <span>Restore Built-In</span>
              </button>
            )}
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div className="bg-black/40 p-3 rounded-xl border border-white/[0.06]">
            <span className="text-[10px] text-slate-400 block uppercase">Sample Rows (N)</span>
            <span className="text-base font-bold text-cyan-300">
              {activeDataset ? activeDataset.num_samples.toLocaleString() : '569'}
            </span>
          </div>

          <div className="bg-black/40 p-3 rounded-xl border border-white/[0.06]">
            <span className="text-[10px] text-slate-400 block uppercase">Features (K)</span>
            <span className="text-base font-bold text-cyan-300">
              {activeDataset ? activeDataset.num_features : '30'} cols
            </span>
          </div>

          <div className="bg-black/40 p-3 rounded-xl border border-white/[0.06]">
            <span className="text-[10px] text-slate-400 block uppercase">Target Label</span>
            <span className="text-base font-bold text-emerald-400 truncate block">
              {activeDataset ? activeDataset.target_column : 'diagnosis'}
            </span>
          </div>

          <div className="bg-black/40 p-3 rounded-xl border border-white/[0.06]">
            <span className="text-[10px] text-slate-400 block uppercase">Classes / Task</span>
            <span className="text-base font-bold text-purple-300">
              {activeDataset?.num_classes || 2} Classes
            </span>
          </div>
        </div>
      </div>

      {/* Upload Well & Target Column Selector */}
      <div className="space-y-4">
        {/* Drag & Drop Glass Well */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => { playTactileClick('button'); fileInputRef.current?.click() }}
          className={`p-7 sm:p-9 rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition-all border-2 border-dashed ${
            dragOver
              ? 'border-cyan-400 bg-cyan-950/20 shadow-[0_0_20px_rgba(6,182,212,0.2)]'
              : 'border-white/[0.12] bg-white/[0.02] hover:bg-white/[0.04] hover:border-cyan-500/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={onInputChange}
            className="hidden"
          />

          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500/20 via-indigo-500/20 to-purple-500/20 border border-cyan-500/30 flex items-center justify-center mb-3 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
            <Upload className="w-7 h-7 text-cyan-400" />
          </div>

          {selectedFile ? (
            <div className="space-y-1.5">
              <span className="text-sm font-bold text-white font-mono flex items-center justify-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                {selectedFile.name}
              </span>
              <p className="text-xs text-slate-400 font-mono">
                {(selectedFile.size / 1024).toFixed(1)} KB — Click to choose a different CSV
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <span className="text-sm font-semibold text-slate-200">
                Drag &amp; Drop any CSV dataset here, or <span className="text-cyan-400 underline underline-offset-4 font-bold">browse files</span>
              </span>
              <p className="text-xs text-slate-400">
                Supports any tabular classification dataset (e.g. Healthcare, Weather, Finance, Sensor Telemetry)
              </p>
            </div>
          )}
        </div>

        {/* Selected File: Column Preview & Target Selector */}
        {selectedFile && (
          <div className="glass-card p-5 space-y-4 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <label className="text-xs font-mono font-bold uppercase text-slate-300 block mb-1">
                  1. Choose Classification Target Column
                </label>
                <p className="text-xs text-slate-400">
                  Select the column that represents the prediction outcome/label
                </p>
              </div>

              {peekLoading ? (
                <div className="flex items-center gap-2 text-xs text-cyan-400 font-mono">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Inspecting columns...</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <select
                    value={targetColumn}
                    onChange={(e) => { playTactileClick('switch'); setTargetColumn(e.target.value) }}
                    className="bg-black/50 border border-white/[0.15] text-cyan-300 rounded-xl px-3.5 py-2 text-xs font-mono font-bold focus:outline-none focus:border-cyan-400 shadow-inner"
                  >
                    {columns.map((c) => (
                      <option key={c} value={c} className="bg-slate-900 text-white">
                        Target: {c}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Target Column Info Banner */}
            {targetColumn && (
              <div className="bg-white/[0.03] p-3.5 rounded-xl border border-white/[0.08] text-xs font-mono flex items-center justify-between text-slate-300">
                <span>
                  Feature columns: <strong>{columns.filter(c => c !== targetColumn).length}</strong> detected
                </span>
                <span className="text-emerald-400 font-semibold">
                  Target: {targetColumn}
                </span>
              </div>
            )}

            {/* Action Bar */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.06]">
              <button
                onClick={() => { setSelectedFile(null); setColumns([]) }}
                className="btn-glass px-4 py-2 text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>

              <button
                onClick={handleUpload}
                disabled={uploading || !targetColumn}
                className="btn-glow-cyan px-6 py-2.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mounting ({uploadPct}%)...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Mount &amp; Activate Dataset</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Notifications */}
        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2.5 font-mono shadow-[0_0_15px_rgba(244,63,94,0.1)]">
            <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2.5 font-mono shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
      </div>
    </section>
  )
}
