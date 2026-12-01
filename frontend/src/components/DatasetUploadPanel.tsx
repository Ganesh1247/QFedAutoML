import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Upload,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Loader2,
  FileSpreadsheet,
  Sparkles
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

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      const file = e.dataTransfer.files?.[0]
      if (file) handleFileSelect(file)
    },
    [handleFileSelect]
  )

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
      setSuccessMsg(
        'Reset complete: Platform restored to built-in Wisconsin Breast Cancer dataset.'
      )
      onDatasetChange?.()
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to reset dataset.')
    } finally {
      setResetting(false)
    }
  }

  const isCustom = activeDataset?.source === 'user_upload'

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card space-y-5">
      {/* Panel Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-base text-slate-900">
                Dataset Ingestion &amp; Registry
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 font-semibold">
                CSV ENGINE
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Hot-swap custom classification datasets for Quantum QAOA feature selection &amp;
              Federated training
            </p>
          </div>
        </div>

        {/* Current State Indicator */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-mono text-emerald-800">
            <span>Local Disk Only (No Cloud)</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
            <span
              className={`w-2 h-2 rounded-full ${isCustom ? 'bg-violet-600' : 'bg-emerald-500'}`}
            />
            <span className="text-xs font-mono font-medium text-slate-700">
              {isCustom ? 'Custom CSV Active' : 'Starter Dataset Active'}
            </span>
          </div>
        </div>
      </div>

      {/* Active Dataset Summary Card */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-blue-700 text-xs font-mono font-semibold flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> MOUNTED REGISTRY:
            </span>
            <span className="font-mono text-xs font-semibold text-slate-900 bg-white px-2.5 py-1 rounded-md border border-slate-200">
              {activeDataset?.filename || 'Wisconsin Diagnostic Breast Cancer (sklearn 569x30)'}
            </span>
          </div>

          {isCustom && (
            <button
              onClick={handleReset}
              disabled={resetting}
              className="btn-secondary px-3 py-1.5 text-xs font-mono text-rose-700 border-rose-200 hover:bg-rose-50 flex items-center gap-1.5 cursor-pointer"
              title="Restore default starter dataset"
            >
              {resetting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5" />
              )}
              <span>Restore Built-In</span>
            </button>
          )}
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div className="bg-white p-3 rounded-lg border border-slate-200">
            <span className="text-[10px] text-slate-500 block uppercase">Sample Rows (N)</span>
            <span className="text-base font-bold text-slate-900 tabular-nums">
              {activeDataset ? activeDataset.num_samples.toLocaleString() : '569'}
            </span>
          </div>

          <div className="bg-white p-3 rounded-lg border border-slate-200">
            <span className="text-[10px] text-slate-500 block uppercase">Features (K)</span>
            <span className="text-base font-bold text-blue-700 tabular-nums">
              {activeDataset ? activeDataset.num_features : '30'} cols
            </span>
          </div>

          <div className="bg-white p-3 rounded-lg border border-slate-200">
            <span className="text-[10px] text-slate-500 block uppercase">Target Label</span>
            <span className="text-base font-bold text-emerald-700 truncate block">
              {activeDataset ? activeDataset.target_column : 'diagnosis'}
            </span>
          </div>

          <div className="bg-white p-3 rounded-lg border border-slate-200">
            <span className="text-[10px] text-slate-500 block uppercase">Task Type</span>
            <span className="text-base font-bold text-violet-700 capitalize">
              {activeDataset?.task_type === 'regression'
                ? 'Regression'
                : `${activeDataset?.num_classes || 2} Classes`}
            </span>
          </div>
        </div>
      </div>

      {/* Upload Dropzone & Target Column Selector */}
      <div className="space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => {
            playTactileClick('button')
            fileInputRef.current?.click()
          }}
          className={`p-7 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition-all border-2 border-dashed ${
            dragOver
              ? 'border-blue-500 bg-blue-50'
              : 'border-slate-300 bg-slate-50/70 hover:bg-slate-50 hover:border-blue-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={onInputChange}
            className="hidden"
          />

          <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 shadow-2xs flex items-center justify-center mb-3">
            <Upload className="w-5 h-5 text-blue-600" />
          </div>

          {selectedFile ? (
            <div className="space-y-1">
              <span className="text-sm font-semibold text-slate-900 font-mono flex items-center justify-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                {selectedFile.name}
              </span>
              <p className="text-xs text-slate-500 font-mono">
                {(selectedFile.size / 1024).toFixed(1)} KB — Click to choose a different CSV
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <span className="text-sm font-medium text-slate-700">
                Drag &amp; drop any CSV dataset here, or{' '}
                <span className="text-blue-600 underline underline-offset-4 font-semibold">
                  browse files
                </span>
              </span>
              <p className="text-xs text-slate-500">
                Supports any tabular classification dataset (Healthcare, Weather, Finance, Sensor
                Telemetry)
              </p>
            </div>
          )}
        </div>

        {/* Selected File: Column Preview & Target Selector */}
        {selectedFile && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <label className="text-xs font-mono font-bold uppercase text-slate-700 block mb-0.5">
                  1. Choose Classification Target Column
                </label>
                <p className="text-xs text-slate-500">
                  Select the column that represents the prediction outcome/label
                </p>
              </div>

              {peekLoading ? (
                <div className="flex items-center gap-2 text-xs text-blue-600 font-mono">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Inspecting columns...</span>
                </div>
              ) : (
                <select
                  value={targetColumn}
                  onChange={(e) => {
                    playTactileClick('switch')
                    setTargetColumn(e.target.value)
                  }}
                  className="glass-input px-3.5 py-2 text-xs font-mono font-semibold text-slate-900"
                >
                  {columns.map((c) => (
                    <option key={c} value={c}>
                      Target: {c}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {targetColumn && (
              <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs font-mono flex items-center justify-between text-slate-600">
                <span>
                  Feature columns:{' '}
                  <strong className="text-slate-900">
                    {columns.filter((c) => c !== targetColumn).length}
                  </strong>{' '}
                  detected
                </span>
                <span className="text-emerald-700 font-semibold">Target: {targetColumn}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
              <button
                onClick={() => {
                  setSelectedFile(null)
                  setColumns([])
                }}
                className="btn-secondary px-4 py-2 text-xs cursor-pointer"
              >
                Cancel
              </button>

              <button
                onClick={handleUpload}
                disabled={uploading || !targetColumn}
                className="btn-primary px-5 py-2 text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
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
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2.5 font-mono">
            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2.5 font-mono">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
      </div>
    </section>
  )
}
