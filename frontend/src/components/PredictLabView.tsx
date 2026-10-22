import React, { useEffect, useState } from 'react'
import {
  Zap,
  Activity,
  CheckCircle2,
  Clock,
  Sparkles,
  Sliders,
  Cpu,
  Layers,
  FileSpreadsheet,
  RotateCcw,
  Compass,
  ArrowRight,
  TrendingUp,
  CloudSun,
  CloudRain,
  Snowflake,
  CloudFog,
  CloudDrizzle,
  AlertCircle
} from 'lucide-react'
import { runPrediction, ActiveDatasetInfo } from '../services/api'
import { ModelVersion, PredictionResult } from '../types'

interface PredictLabViewProps {
  models: ModelVersion[]
  activeDataset?: ActiveDatasetInfo | null
}

const defaultBreastCancerLabels = [
  'Mean Radius', 'Mean Texture', 'Mean Perimeter', 'Mean Area', 'Mean Smoothness',
  'Mean Compactness', 'Mean Concavity', 'Mean Concave Points', 'Mean Symmetry', 'Mean Fractal Dimension',
  'Radius Error', 'Texture Error', 'Perimeter Error', 'Area Error', 'Smoothness Error',
  'Compactness Error', 'Concavity Error', 'Concave Points Error', 'Symmetry Error', 'Fractal Dimension Error',
  'Worst Radius', 'Worst Texture', 'Worst Perimeter', 'Worst Area', 'Worst Smoothness',
  'Worst Compactness', 'Worst Concavity', 'Worst Concave Points', 'Worst Symmetry', 'Worst Fractal Dimension'
]

const defaultBreastCancerDefaults = [
  17.99, 10.38, 122.8, 1001.0, 0.1184, 0.2776, 0.3001, 0.1471,
  0.2419, 0.07871, 1.095, 0.9053, 8.589, 153.4, 0.006399, 0.04904,
  0.05373, 0.01587, 0.03003, 0.006193, 25.38, 17.33, 184.6, 2019.0,
  0.1622, 0.6656, 0.7119, 0.2654, 0.4601, 0.1189
]

export const PredictLabView: React.FC<PredictLabViewProps> = ({ models, activeDataset }) => {
  const [selectedModelId, setSelectedModelId] = useState<number | undefined>(undefined)
  const [features, setFeatures] = useState<number[]>(defaultBreastCancerDefaults)
  const [predictionResult, setPredictionResult] = useState<PredictionResult | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [activePresetLabel, setActivePresetLabel] = useState<string | null>(null)

  // Configure feature inputs when activeDataset changes
  useEffect(() => {
    if (activeDataset?.feature_columns && activeDataset.feature_columns.length > 0) {
      // Use sample_presets if available for initial values, or feature_stats median
      const presets = activeDataset.sample_presets
      if (presets && Object.keys(presets).length > 0) {
        const firstKey = Object.keys(presets)[0]
        setFeatures([...presets[firstKey]])
        setActivePresetLabel(firstKey)
      } else if (activeDataset.feature_stats) {
        const statsVals = activeDataset.feature_columns.map(
          (col) => activeDataset.feature_stats?.[col]?.median ?? 10.0
        )
        setFeatures(statsVals)
      } else {
        setFeatures(activeDataset.feature_columns.map((_, i) => +(10.0 + i * 2).toFixed(2)))
      }
    } else {
      setFeatures(defaultBreastCancerDefaults)
    }
  }, [activeDataset])

  // Debounced auto-prediction on feature or model change
  useEffect(() => {
    if (features.length > 0) {
      const timer = setTimeout(() => {
        handleRunInference()
      }, 250)
      return () => clearTimeout(timer)
    }
  }, [features, selectedModelId])

  const featureLabels = activeDataset?.feature_columns && activeDataset.feature_columns.length > 0
    ? activeDataset.feature_columns
    : defaultBreastCancerLabels

  const handleRunInference = async () => {
    setIsLoading(true)
    try {
      const res = await runPrediction({
        features: features,
        model_id: selectedModelId,
      })
      setPredictionResult(res)
    } catch (err: any) {
      console.error('Inference error:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFeatureChange = (index: number, val: number) => {
    setActivePresetLabel(null)
    setFeatures((prev) => {
      const copy = [...prev]
      copy[index] = val
      return copy
    })
  }

  const applyPreset = (label: string, values: number[]) => {
    setActivePresetLabel(label)
    setFeatures([...values])
  }

  // Pre-calculate scenario icon
  const getScenarioIcon = (label: string) => {
    const l = label.toLowerCase()
    if (l.includes('sun')) return CloudSun
    if (l.includes('rain')) return CloudRain
    if (l.includes('snow')) return Snowflake
    if (l.includes('fog')) return CloudFog
    if (l.includes('drizzle')) return CloudDrizzle
    return Sparkles
  }

  const targetCol = activeDataset?.target_column || 'diagnosis'
  const isCustomDataset = Boolean(activeDataset && activeDataset.source === 'user_upload')

  // Outcome color palette
  const getOutcomeColor = (label: string) => {
    const l = label.toLowerCase()
    if (l.includes('sun')) return 'from-amber-400 to-orange-500 text-amber-300 border-amber-500/40 bg-amber-950/20'
    if (l.includes('rain')) return 'from-cyan-400 to-blue-600 text-cyan-300 border-cyan-500/40 bg-cyan-950/20'
    if (l.includes('snow')) return 'from-blue-200 to-indigo-400 text-blue-200 border-blue-400/40 bg-blue-950/20'
    if (l.includes('fog')) return 'from-slate-300 to-slate-500 text-slate-300 border-slate-500/40 bg-slate-900/30'
    if (l.includes('drizzle')) return 'from-teal-300 to-cyan-500 text-teal-300 border-teal-500/40 bg-teal-950/20'
    if (l.includes('benign')) return 'from-emerald-400 to-teal-500 text-emerald-300 border-emerald-500/40 bg-emerald-950/20'
    if (l.includes('malignant')) return 'from-rose-500 to-red-600 text-rose-300 border-rose-500/40 bg-rose-950/20'
    return 'from-cyan-400 to-indigo-500 text-cyan-300 border-cyan-500/40 bg-cyan-950/20'
  }

  // Build full probability entries
  const classEntries: { label: string; prob: number }[] = []
  if (predictionResult?.class_probabilities) {
    Object.entries(predictionResult.class_probabilities).forEach(([k, v]) => {
      classEntries.push({ label: k, prob: v })
    })
  } else if (activeDataset?.class_labels && predictionResult?.probabilities) {
    activeDataset.class_labels.forEach((lbl, idx) => {
      classEntries.push({ label: lbl, prob: predictionResult.probabilities[idx] ?? 0 })
    })
  } else if (predictionResult?.probabilities) {
    predictionResult.probabilities.forEach((p, idx) => {
      classEntries.push({ label: `Class ${idx}`, prob: p })
    })
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Header Card */}
      <div className="glass-panel p-6 border-white/[0.08] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-cyan-500/10 via-indigo-500/5 to-transparent rounded-full blur-3xl -z-10" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                <Zap className="w-5 h-5" />
              </span>
              <h2 className="text-xl sm:text-2xl font-display font-extrabold text-white tracking-tight">
                Live Inference & Prediction Playground
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-950/80 border border-cyan-500/40 text-cyan-300">
                REAL-TIME API
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Adjust continuous feature inputs with live debounced model scoring. Test scenarios, examine probability distributions, and verify multi-class decision boundaries.
            </p>
          </div>

          {/* Model Selector */}
          <div className="flex items-center gap-2.5 shrink-0 bg-white/[0.03] p-1.5 px-3 rounded-xl border border-white/[0.08]">
            <span className="text-xs text-slate-400 font-medium">Model:</span>
            <select
              value={selectedModelId || ''}
              onChange={(e) => setSelectedModelId(e.target.value ? Number(e.target.value) : undefined)}
              className="bg-[#090e1c] border border-white/[0.12] text-cyan-300 rounded-lg px-3 py-1.5 text-xs font-mono font-semibold focus:outline-none focus:border-cyan-400 cursor-pointer"
            >
              <option value="">Auto-Route: Active Production</option>
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.model_name} {m.is_production ? '★ (Prod)' : `(#${m.id})`}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Real-World Scenario Quick Presets */}
        {activeDataset?.sample_presets && Object.keys(activeDataset.sample_presets).length > 0 && (
          <div className="mt-5 pt-4 border-t border-white/[0.06] flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mr-2">
              <Compass className="w-3.5 h-3.5 text-cyan-400" />
              <span>One-Click Test Scenarios:</span>
            </span>
            {Object.entries(activeDataset.sample_presets).map(([presetName, presetVals]) => {
              const Icon = getScenarioIcon(presetName)
              const isSelected = activePresetLabel === presetName
              return (
                <button
                  key={presetName}
                  onClick={() => applyPreset(presetName, presetVals)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white font-bold shadow-[0_0_16px_rgba(6,182,212,0.4)] scale-105'
                      : 'bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 border border-white/[0.08] hover:border-cyan-500/40'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="capitalize">{presetName} Scenario</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Main Grid: Feature Signal Sliders (Left 7 cols) + Prediction Display (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Interactive Feature Sliders */}
        <div className="lg:col-span-7 glass-panel p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                Input Feature Channels ({features.length} Signals)
              </h3>
            </div>
            <span className="text-xs text-slate-400 font-mono">
              Dataset: <strong className="text-white">{activeDataset?.filename || 'Breast Cancer'}</strong>
            </span>
          </div>

          {/* Sliders Container */}
          <div className="space-y-3.5 max-h-[560px] overflow-y-auto pr-2">
            {features.map((val, idx) => {
              const label = featureLabels[idx] || `Feature ${idx + 1}`
              const stat = activeDataset?.feature_stats?.[label]
              
              // Safely compute bounds from dataset statistics
              const minVal = stat?.min !== undefined ? Math.floor(stat.min) : 0
              const maxVal = stat?.max !== undefined ? Math.ceil(stat.max * 1.05) : Math.max(100, Math.ceil(val * 2))
              const stepVal = stat?.step !== undefined ? stat.step : 0.01

              return (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-white/[0.025] hover:bg-white/[0.04] border border-white/[0.06] hover:border-cyan-500/30 transition-all space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200 truncate max-w-[220px]" title={label}>
                      {label}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500 font-mono">
                        [{minVal} → {maxVal}]
                      </span>
                      <input
                        type="number"
                        value={val}
                        step={stepVal}
                        onChange={(e) => handleFeatureChange(idx, parseFloat(e.target.value) || 0)}
                        className="w-24 bg-[#080d1a] border border-white/[0.12] focus:border-cyan-400 text-cyan-300 font-mono font-bold rounded-md px-2 py-0.5 text-right text-xs"
                      />
                    </div>
                  </div>

                  {/* Gradient Track Slider */}
                  <input
                    type="range"
                    min={minVal}
                    max={maxVal}
                    step={stepVal}
                    value={val}
                    onChange={(e) => handleFeatureChange(idx, parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 transition-all"
                  />
                </div>
              )
            })}
          </div>

          <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span>Real-time evaluation active</span>
            </span>
            <span className="font-mono text-cyan-400">Target: {targetCol}</span>
          </div>
        </div>

        {/* Right Column: Prediction Results & Probability Breakdown */}
        <div className="lg:col-span-5 space-y-5">
          {/* Main Hero Result Card */}
          <div className="glass-panel p-6 space-y-5 border-white/[0.08] relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                <h3 className="text-xs font-bold font-mono text-cyan-400 uppercase tracking-wider">
                  Live Prediction Readout
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>{predictionResult ? `${predictionResult.latency_ms} ms` : 'Standby'}</span>
              </span>
            </div>

            {predictionResult ? (
              <div className="space-y-5">
                {/* Large Prediction Badge */}
                <div
                  className={`p-6 rounded-2xl border text-center space-y-2 shadow-xl ${getOutcomeColor(
                    predictionResult.predicted_label
                  )}`}
                >
                  <span className="text-xs font-mono uppercase tracking-widest font-semibold opacity-80">
                    Predicted {targetCol}
                  </span>
                  <div className="text-3xl sm:text-4xl font-display font-black tracking-tight capitalize text-white">
                    {predictionResult.predicted_label}
                  </div>
                  <div className="text-xs font-mono font-bold text-white/90">
                    Confidence: {(predictionResult.confidence_score * 100).toFixed(1)}%
                  </div>
                </div>

                {/* Plain English Explanation */}
                <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs text-slate-300 space-y-1">
                  <div className="font-semibold text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Real-time Decision Logic</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Based on your active channel inputs, the production AI model classifies the target <strong>{targetCol}</strong> as <strong className="text-white capitalize">{predictionResult.predicted_label}</strong> with <strong>{(predictionResult.confidence_score * 100).toFixed(1)}% statistical certainty</strong>.
                  </p>
                </div>

                {/* Full Probability Distribution Bars */}
                {classEntries.length > 0 && (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                      <span>Category Likelihood</span>
                      <span>Probability</span>
                    </div>

                    <div className="space-y-2">
                      {classEntries.map((item, i) => {
                        const isWinner = item.label === predictionResult.predicted_label
                        const pct = Math.min(100, Math.max(0, item.prob * 100))
                        return (
                          <div key={i} className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-mono">
                              <span className={`capitalize ${isWinner ? 'text-white font-bold' : 'text-slate-400'}`}>
                                {item.label}
                              </span>
                              <span className={`font-bold ${isWinner ? 'text-cyan-400' : 'text-slate-400'}`}>
                                {pct.toFixed(1)}%
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-white/[0.05] overflow-hidden border border-white/[0.06]">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  isWinner
                                    ? 'bg-gradient-to-r from-cyan-400 to-indigo-500 shadow-[0_0_10px_rgba(6,182,212,0.6)]'
                                    : 'bg-slate-700/60'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Audit & Model Telemetry */}
                <div className="pt-3 border-t border-white/[0.06] grid grid-cols-2 gap-2 text-xs font-mono text-slate-400">
                  <div className="p-2 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                    <div className="text-[10px] text-slate-500">Active Model</div>
                    <div className="text-slate-200 font-semibold truncate">{predictionResult.model_name}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                    <div className="text-[10px] text-slate-500">Architecture</div>
                    <div className="text-cyan-400 font-semibold uppercase">{predictionResult.architecture}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-16 text-center space-y-3">
                <Zap className="w-8 h-8 text-cyan-400 animate-pulse mx-auto" />
                <p className="text-xs text-slate-400">Evaluating features in real time...</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}
