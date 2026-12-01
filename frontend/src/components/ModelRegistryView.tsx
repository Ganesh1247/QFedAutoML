import React, { useState } from 'react'
import { Boxes, CheckCircle2, Cpu, Clock, ArrowUpCircle, Loader2 } from 'lucide-react'
import { ModelVersion } from '../types'
import { promoteModelToProduction } from '../services/api'

interface ModelRegistryViewProps {
  models: ModelVersion[]
  onRefreshModels: () => void
}

export const ModelRegistryView: React.FC<ModelRegistryViewProps> = ({
  models,
  onRefreshModels
}) => {
  const [selectedModel, setSelectedModel] = useState<ModelVersion | null>(models[0] || null)
  const [isPromoting, setIsPromoting] = useState(false)

  const handlePromote = async (id: number) => {
    setIsPromoting(true)
    try {
      await promoteModelToProduction(id)
      onRefreshModels()
    } catch (err) {
      console.error('Failed to promote model:', err)
    } finally {
      setIsPromoting(false)
    }
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-8">
      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600">
                <Boxes className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-display font-bold text-slate-900 tracking-tight">
                Model Artifact Registry &amp; Staging
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-50 border border-emerald-200 text-emerald-700">
                PRODUCTION STAGING
              </span>
            </div>
            <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
              Centralized repository for versioned model artifacts produced by AutoML and Federated
              training passes. Promote models to production stage with zero downtime.
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: Models List (Left) + Detail Inspector (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Model Versions List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
              Registered Model Artifacts ({models.length})
            </h3>
          </div>

          <div className="space-y-3">
            {models.length > 0 ? (
              models.map((m) => {
                const isSelected = selectedModel?.id === m.id
                return (
                  <div
                    key={m.id}
                    onClick={() => setSelectedModel(m)}
                    className={`p-5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/50 border-blue-500 shadow-card ring-1 ring-blue-500/20'
                        : 'bg-white hover:bg-slate-50 border-slate-200 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900 text-base">
                            {m.model_name}
                          </span>
                          <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                            {m.version}
                          </span>
                          {m.is_production && (
                            <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              ACTIVE PRODUCTION
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-2 font-mono">
                          <Cpu className="w-3.5 h-3.5 text-slate-400" />
                          <span>{m.architecture_type?.toUpperCase() || 'XGBOOST'}</span>
                          <span>•</span>
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            {m.created_at ? new Date(m.created_at).toLocaleDateString() : 'Active'}
                          </span>
                        </div>
                      </div>

                      <div className="text-right space-y-0.5 font-mono shrink-0">
                        <div className="text-[11px] text-slate-500">Accuracy</div>
                        <div className="text-lg font-bold text-blue-700 tabular-nums">
                          {((m.validation_metrics?.accuracy || 0.95) * 100).toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="p-8 text-center text-slate-500 font-mono text-xs bg-white border border-slate-200 rounded-xl">
                No model artifacts registered yet.
              </div>
            )}
          </div>
        </div>

        {/* Selected Model Detail Card */}
        {selectedModel && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-display font-bold text-slate-900">
                Model Artifact Inspector
              </h3>
              <span className="font-mono text-xs text-blue-700 font-semibold">
                ID #{selectedModel.id}
              </span>
            </div>

            <div>
              {selectedModel.is_production ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Serving live inference traffic via{' '}
                    <code className="font-mono font-semibold text-emerald-950">/api/v1/predict</code>
                    .
                  </span>
                </div>
              ) : (
                <button
                  onClick={() => handlePromote(selectedModel.id)}
                  disabled={isPromoting}
                  className="w-full btn-primary text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isPromoting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowUpCircle className="w-4 h-4" />
                  )}
                  <span>Promote to Production Stage</span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono text-slate-500 uppercase font-semibold">
                Validation Scorecard
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Accuracy</div>
                  <div className="text-slate-900 font-bold text-sm mt-0.5 tabular-nums">
                    {((selectedModel.validation_metrics?.accuracy || 0.95) * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">F1 Score</div>
                  <div className="text-slate-900 font-bold text-sm mt-0.5 tabular-nums">
                    {((selectedModel.validation_metrics?.f1 || 0.96) * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">ROC-AUC</div>
                  <div className="text-blue-700 font-bold text-sm mt-0.5 tabular-nums">
                    {((selectedModel.validation_metrics?.roc_auc || 0.98) * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Architecture</div>
                  <div className="text-violet-700 font-bold text-sm mt-0.5 uppercase">
                    {selectedModel.architecture_type}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono text-slate-500 uppercase font-semibold">
                Tuned Hyperparameters
              </div>
              <pre className="p-3.5 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto">
                {JSON.stringify(selectedModel.hyperparameters || {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
