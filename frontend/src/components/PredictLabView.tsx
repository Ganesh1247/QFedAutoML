import React, { useEffect, useState } from 'react'
import {
  Zap,
  Clock,
  Sparkles,
  Sliders,
  Compass,
  CloudSun,
  CloudRain,
  Snowflake,
  CloudFog,
  CloudDrizzle,
  Search,
  RotateCcw
} from 'lucide-react'
import { runPrediction, ActiveDatasetInfo } from '../services/api'
import { ModelVersion, PredictionResult } from '../types'

interface PredictLabViewProps {
  models: ModelVersion[]
  activeDataset?: ActiveDatasetInfo | null
  initialModelId?: number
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

export const PredictLabView: React.FC<PredictLabViewProps> = ({
  models,
  activeDataset,
  initialModelId
}) => {
  const [selectedModelId, setSelectedModelId] = useState<number | undefined>(initialModelId)
  const [features, setFeatures] = useState<number[]>(defaultBreastCancerDefaults)
  const [predictionResult, setPredictionResult] = useState<PredictionResult | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [activePresetLabel, setActivePresetLabel] = useState<string | null>(null)
  const [featureFilter, setFeatureFilter] = useState<string>('')

  useEffect(() => {
    if (initialModelId !== undefined) {
      setSelectedModelId(initialModelId)
    }
  }, [initialModelId])

  useEffect(() => {
    if (activeDataset?.feature_columns && activeDataset.feature_columns.length > 0) {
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

  useEffect(() => {
    if (features.length > 0) {
      const timer = setTimeout(() => {
        handleRunInference()
      }, 250)
      return () => clearTimeout(timer)
    }
  }, [features, selectedModelId])

  const featureLabels =
    activeDataset?.feature_columns && activeDataset.feature_columns.length > 0
      ? activeDataset.feature_columns
      : defaultBreastCancerLabels

  const handleRunInference = async () => {
    setIsLoading(true)
    try {
      const res = await runPrediction({
        features,
        model_id: selectedModelId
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

  const resetToDefaults = () => {
    setActivePresetLabel(null)
    if (activeDataset?.feature_stats && activeDataset.feature_columns) {
      setFeatures(
        activeDataset.feature_columns.map((col) => activeDataset.feature_stats?.[col]?.median ?? 10.0)
      )
    } else {
      setFeatures(defaultBreastCancerDefaults)
    }
  }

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

  const getOutcomeColor = (label: string) => {
    const l = label.toLowerCase()
    if (l.includes('sun')) return 'text-amber-800 border-amber-200 bg-amber-50'
    if (l.includes('rain')) return 'text-blue-800 border-blue-200 bg-blue-50'
    if (l.includes('snow')) return 'text-indigo-800 border-indigo-200 bg-indigo-50'
    if (l.includes('fog')) return 'text-slate-800 border-slate-300 bg-slate-100'
    if (l.includes('drizzle')) return 'text-teal-800 border-teal-200 bg-teal-50'
    if (l.includes('benign')) return 'text-emerald-800 border-emerald-200 bg-emerald-50'
    if (l.includes('malignant')) return 'text-rose-800 border-rose-200 bg-rose-50'
    return 'text-blue-800 border-blue-200 bg-blue-50'
  }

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

  const filteredIndices = features
    .map((_, idx) => idx)
    .filter((idx) => {
      if (!featureFilter.trim()) return true
      const label = (featureLabels[idx] || `Feature ${idx + 1}`).toLowerCase()
      return label.includes(featureFilter.trim().toLowerCase())
    })

  return (
    <div className="space-y-6 animate-fadeIn pb-8">
      {/* Top Header Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="p-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-600">
                <Zap className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-display font-bold text-slate-900 tracking-tight">
                Live Inference &amp; Prediction Playground
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-blue-50 border border-blue-200 text-blue-700">
                REAL-TIME API
              </span>
            </div>
            <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
              Adjust continuous feature inputs with live debounced model scoring. Test scenarios,
              examine probability distributions, and verify multi-class decision boundaries.
            </p>
          </div>

          {/* Model Selector */}
          <div className="flex items-center gap-2.5 shrink-0 bg-slate-50 p-1.5 px-3 rounded-xl border border-slate-200">
            <span className="text-xs text-slate-500 font-medium">Model:</span>
            <select
              value={selectedModelId || ''}
              onChange={(e) =>
                setSelectedModelId(e.target.value ? Number(e.target.value) : undefined)
              }
              className="glass-input px-3 py-1.5 text-xs font-mono font-semibold text-slate-900 cursor-pointer"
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
          <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mr-1">
              <Compass className="w-3.5 h-3.5 text-blue-600" />
              <span>Test Scenarios:</span>
            </span>
            {Object.entries(activeDataset.sample_presets).map(([presetName, presetVals]) => {
              const Icon = getScenarioIcon(presetName)
              const isSelected = activePresetLabel === presetName
              return (
                <button
                  key={presetName}
                  onClick={() => applyPreset(presetName, presetVals)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 font-semibold shadow-2xs'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="capitalize">{presetName}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Main Grid: Feature Signal Sliders (Left 7 cols) + Prediction Display (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Interactive Feature Sliders */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
                Input Feature Channels ({features.length} Signals)
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={featureFilter}
                  onChange={(e) => setFeatureFilter(e.target.value)}
                  placeholder="Filter features..."
                  className="glass-input pl-8 pr-2.5 py-1 text-xs w-40"
                />
              </div>
              <button
                onClick={resetToDefaults}
                title="Reset feature values"
                className="btn-secondary px-2.5 py-1 text-xs flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1.5">
            {filteredIndices.map((idx) => {
              const val = features[idx]
              const label = featureLabels[idx] || `Feature ${idx + 1}`
              const catMap = activeDataset?.categorical_mappings?.[label]
              const stat = activeDataset?.feature_stats?.[label]

              if (catMap) {
                const entries = Object.entries(catMap).sort((a, b) => a[1] - b[1])
                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-50/70 hover:bg-slate-50 border border-slate-200 transition-colors flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-slate-800 truncate block" title={label}>
                        {label}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        Categorical ({entries.length} options)
                      </span>
                    </div>
                    <select
                      value={Math.round(val)}
                      onChange={(e) => handleFeatureChange(idx, Number(e.target.value))}
                      className="glass-input px-3 py-1.5 text-xs font-mono font-semibold text-blue-700 cursor-pointer"
                    >
                      {entries.map(([catName, catCode]) => (
                        <option key={catName} value={catCode}>
                          {catName}
                        </option>
                      ))}
                    </select>
                  </div>
                )
              }

              const minVal = stat?.min !== undefined ? Math.floor(stat.min) : 0
              const maxVal =
                stat?.max !== undefined ? Math.ceil(stat.max * 1.05) : Math.max(100, Math.ceil(val * 2))
              const stepVal = stat?.step !== undefined ? stat.step : 0.01

              return (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-slate-50/70 hover:bg-slate-50 border border-slate-200 transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-medium text-slate-800 truncate" title={label}>
                      {label}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-slate-400 font-mono">
                        [{minVal} → {maxVal}]
                      </span>
                      <input
                        type="number"
                        value={val}
                        step={stepVal}
                        onChange={(e) => handleFeatureChange(idx, parseFloat(e.target.value) || 0)}
                        className="w-24 glass-input font-mono font-semibold text-blue-700 px-2 py-0.5 text-right text-xs"
                      />
                    </div>
                  </div>

                  <input
                    type="range"
                    min={minVal}
                    max={maxVal}
                    step={stepVal}
                    value={val}
                    onChange={(e) => handleFeatureChange(idx, parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                </div>
              )
            })}
            {filteredIndices.length === 0 && (
              <div className="py-8 text-center text-xs text-slate-500">
                No features match "{featureFilter}".
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  isLoading ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
                }`}
              />
              <span>{isLoading ? 'Scoring...' : 'Real-time evaluation active'}</span>
            </span>
            <span className="font-mono text-blue-700 font-medium">Target: {targetCol}</span>
          </div>
        </div>

        {/* Right Column: Prediction Results & Probability Breakdown */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <h3 className="text-xs font-bold font-mono text-slate-900 uppercase tracking-wider">
                  Live Prediction Readout
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-blue-600" />
                <span>{predictionResult ? `${predictionResult.latency_ms} ms` : 'Standby'}</span>
              </span>
            </div>

            {predictionResult ? (
              <div className="space-y-5">
                {(() => {
                  const isRegression =
                    predictionResult.task_type === 'regression' ||
                    activeDataset?.task_type === 'regression'
                  const tStats = predictionResult.target_stats || activeDataset?.target_stats
                  const rangePct =
                    tStats && tStats.max > tStats.min
                      ? Math.min(
                          100,
                          Math.max(
                            0,
                            ((predictionResult.prediction - tStats.min) /
                              (tStats.max - tStats.min)) *
                              100
                          )
                        )
                      : 50

                  return (
                    <>
                      <div
                        className={`p-6 rounded-xl border text-center space-y-1.5 ${
                          isRegression
                            ? 'text-blue-900 border-blue-200 bg-blue-50'
                            : getOutcomeColor(predictionResult.predicted_label)
                        }`}
                      >
                        <span className="text-[11px] font-mono uppercase tracking-wider font-semibold opacity-80">
                          {isRegression ? `Predicted ${targetCol} Value` : `Predicted ${targetCol}`}
                        </span>
                        <div className="text-3xl font-display font-bold tracking-tight capitalize tabular-nums">
                          {predictionResult.predicted_label}
                        </div>
                        <div className="text-xs font-mono font-semibold tabular-nums">
                          {isRegression
                            ? `Regression Output (${predictionResult.architecture.toUpperCase()})`
                            : `Confidence: ${(predictionResult.confidence_score * 100).toFixed(1)}%`}
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                          <span>Real-time Decision Logic</span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          {isRegression ? (
                            <>
                              Based on your active channel inputs, the trained regression model
                              predicts <strong className="text-slate-900">{targetCol}</strong> ={' '}
                              <strong className="text-slate-900 font-mono">
                                {predictionResult.predicted_label}
                              </strong>
                              .
                            </>
                          ) : (
                            <>
                              Based on your active channel inputs, the production AI model
                              classifies <strong className="text-slate-900">{targetCol}</strong> as{' '}
                              <strong className="text-slate-900 capitalize">
                                {predictionResult.predicted_label}
                              </strong>{' '}
                              with{' '}
                              <strong className="text-slate-900">
                                {(predictionResult.confidence_score * 100).toFixed(1)}% statistical
                                certainty
                              </strong>
                              .
                            </>
                          )}
                        </p>
                      </div>

                      {isRegression && tStats ? (
                        <div className="space-y-3 pt-1">
                          <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                            <span>Dataset Target Range</span>
                            <span className="text-blue-700 font-semibold tabular-nums">
                              {predictionResult.predicted_label}
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden border border-slate-200 relative">
                            <div
                              className="h-full rounded-full bg-blue-600 transition-all duration-300"
                              style={{ width: `${rangePct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums">
                            <span>Min: {tStats.min.toFixed(2)}</span>
                            <span>Median: {tStats.median.toFixed(2)}</span>
                            <span>Max: {tStats.max.toFixed(2)}</span>
                          </div>
                        </div>
                      ) : (
                        classEntries.length > 0 && (
                          <div className="space-y-3 pt-1">
                            <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                              <span>Category Likelihood</span>
                              <span>Probability</span>
                            </div>

                            <div className="space-y-2.5">
                              {classEntries.map((item, i) => {
                                const isWinner = item.label === predictionResult.predicted_label
                                const pct = Math.min(100, Math.max(0, item.prob * 100))
                                return (
                                  <div key={i} className="space-y-1">
                                    <div className="flex items-center justify-between text-xs font-mono">
                                      <span
                                        className={`capitalize ${
                                          isWinner
                                            ? 'text-slate-900 font-bold'
                                            : 'text-slate-500'
                                        }`}
                                      >
                                        {item.label}
                                      </span>
                                      <span
                                        className={`font-bold tabular-nums ${
                                          isWinner ? 'text-blue-700' : 'text-slate-500'
                                        }`}
                                      >
                                        {pct.toFixed(1)}%
                                      </span>
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
                                      <div
                                        className={`h-full rounded-full transition-all duration-300 ${
                                          isWinner ? 'bg-blue-600' : 'bg-slate-300'
                                        }`}
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        )
                      )}
                    </>
                  )
                })()}

                <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-2.5 text-xs font-mono">
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-[10px] text-slate-500">Active Model</div>
                    <div className="text-slate-900 font-semibold truncate">
                      {predictionResult.model_name}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-[10px] text-slate-500">Architecture</div>
                    <div className="text-blue-700 font-semibold uppercase">
                      {predictionResult.architecture}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-16 text-center space-y-3">
                <Zap className="w-8 h-8 text-blue-600 animate-pulse mx-auto" />
                <p className="text-xs text-slate-500">Evaluating features in real time...</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
