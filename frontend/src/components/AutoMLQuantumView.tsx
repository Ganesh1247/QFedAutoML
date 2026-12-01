import React, { useState } from 'react'
import {
  Atom,
  Sparkles,
  Trophy,
  Flame,
  Cpu,
  Loader2,
  ArrowRight,
  GitCompare,
  CheckCircle2
} from 'lucide-react'
import { runAutoML, ActiveDatasetInfo } from '../services/api'
import { LeaderboardCandidate } from '../types'

interface AutoMLQuantumViewProps {
  leaderboardData: {
    total_candidates: number
    best_candidate: any
    leaderboard: LeaderboardCandidate[]
  }
  onRefreshLeaderboard: () => void
  onRefreshModels?: () => void
  onModelTrained?: (modelId?: number) => void
  activeDataset?: ActiveDatasetInfo | null
}

interface ComparedModelRow {
  modelType: string
  label: string
  accuracy: number
  f1: number
  rocAuc: number | null
  timeSec: number
  modelId?: number
  selectedFeatures: string[]
}

const MODEL_CANDIDATES = [
  { id: 'xgboost', label: 'XGBoost (Gradient Boosted Trees)' },
  { id: 'random_forest', label: 'Random Forest (Bagging Ensemble)' },
  { id: 'logistic_regression', label: 'Logistic / Ridge Regression' }
]

export const AutoMLQuantumView: React.FC<AutoMLQuantumViewProps> = ({
  leaderboardData,
  onRefreshLeaderboard,
  onRefreshModels,
  onModelTrained,
  activeDataset
}) => {
  const [modelType, setModelType] = useState('xgboost')
  const [featureOptimizer, setFeatureOptimizer] = useState('quantum')
  const [hpoOptimizer, setHpoOptimizer] = useState('classical')
  const [kFeatures, setKFeatures] = useState(
    activeDataset?.num_features ? Math.min(16, activeDataset.num_features) : 4
  )
  const [isRunning, setIsRunning] = useState(false)
  const [isComparing, setIsComparing] = useState(false)
  const [compareProgress, setCompareProgress] = useState<string | null>(null)
  const [comparedModels, setComparedModels] = useState<ComparedModelRow[]>([])
  const [latestJobResult, setLatestJobResult] = useState<any>(null)
  const [redirectingNotice, setRedirectingNotice] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const datasetName = activeDataset?.filename || 'Wisconsin Breast Cancer'
  const maxK = activeDataset?.num_features ? Math.min(16, activeDataset.num_features) : 16
  const isRegression = activeDataset?.task_type === 'regression'

  const handleRunPipeline = async () => {
    setIsRunning(true)
    setErrorMsg(null)
    setRedirectingNotice(null)
    try {
      const res = await runAutoML({
        model_type: modelType,
        feature_optimizer: featureOptimizer,
        hpo_optimizer: hpoOptimizer,
        k_features: Math.min(kFeatures, maxK)
      })
      setLatestJobResult(res)
      onRefreshLeaderboard()
      onRefreshModels?.()

      const modelId = res?.registered_model_version_id
      setRedirectingNotice(
        `Trained ${res?.model_name || modelType.toUpperCase()} (Model #${modelId || 'Active'}). Redirecting to Inference Lab...`
      )
      setTimeout(() => {
        onModelTrained?.(modelId)
      }, 1100)
    } catch (err: any) {
      setErrorMsg(err?.message || 'AutoML optimization failed.')
    } finally {
      setIsRunning(false)
    }
  }

  const handleCompareAllModels = async () => {
    setIsComparing(true)
    setErrorMsg(null)
    setComparedModels([])
    const rows: ComparedModelRow[] = []

    try {
      for (let i = 0; i < MODEL_CANDIDATES.length; i++) {
        const candidate = MODEL_CANDIDATES[i]
        setCompareProgress(
          `Training ${candidate.label.split(' ')[0]} (${i + 1}/${MODEL_CANDIDATES.length})...`
        )
        const t0 = performance.now()
        const res = await runAutoML({
          model_type: candidate.id,
          feature_optimizer: featureOptimizer,
          hpo_optimizer: hpoOptimizer,
          k_features: Math.min(kFeatures, maxK)
        })
        const elapsed = (performance.now() - t0) / 1000
        const vm = res?.validation_metrics || {}
        rows.push({
          modelType: candidate.id,
          label: candidate.label,
          accuracy: Number(vm.accuracy ?? 0),
          f1: Number(vm.f1 ?? 0),
          rocAuc: vm.roc_auc !== undefined && vm.roc_auc !== null ? Number(vm.roc_auc) : null,
          timeSec: +elapsed.toFixed(2),
          modelId: res?.registered_model_version_id,
          selectedFeatures: res?.feature_selection?.selected_features || []
        })
      }

      // Sort descending by primary score (accuracy / R²)
      rows.sort((a, b) => b.accuracy - a.accuracy)
      setComparedModels(rows)
      onRefreshLeaderboard()
      onRefreshModels?.()
    } catch (err: any) {
      setErrorMsg(err?.message || 'Model comparison failed.')
    } finally {
      setIsComparing(false)
      setCompareProgress(null)
    }
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-8">
      {/* Top Header Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="p-2 rounded-xl bg-violet-50 border border-violet-200 text-violet-600">
                <Atom className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-display font-bold text-slate-900 tracking-tight">
                Quantum-Enhanced AutoML &amp; QAOA Core
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-violet-50 border border-violet-200 text-violet-700">
                QISKIT AER
              </span>
            </div>
            <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
              Selects optimal features via QAOA QUBO, tunes hyperparameters, trains models on{' '}
              <strong className="text-slate-900">{datasetName}</strong>, and lets you benchmark all
              architectures side-by-side before testing in Inference Lab.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleCompareAllModels}
              disabled={isRunning || isComparing}
              className="btn-secondary flex items-center gap-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {isComparing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  <span>{compareProgress || 'Comparing...'}</span>
                </>
              ) : (
                <>
                  <GitCompare className="w-4 h-4 text-blue-600" />
                  <span>Train &amp; Compare All Models</span>
                </>
              )}
            </button>

            <button
              onClick={handleRunPipeline}
              disabled={isRunning || isComparing}
              className="btn-primary flex items-center gap-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {isRunning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Training &amp; Optimizing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Execute &amp; Test in Inference Lab</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Redirect / Completion Banner */}
      {redirectingNotice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2.5 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{redirectingNotice}</span>
          </div>
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600 shrink-0" />
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-mono">
          {errorMsg}
        </div>
      )}

      {/* Control Panel Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quantum Circuit Controls */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-card space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-xs font-bold text-slate-900 font-mono uppercase tracking-wider flex items-center gap-2">
              <Cpu className="w-4 h-4 text-blue-600" />
              <span>Optimizer Parameters</span>
            </h3>
            <span className="text-xs text-slate-500 font-mono">Max Qubits: {maxK}Q</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Feature Optimizer */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">
                Feature Selection Engine
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFeatureOptimizer('quantum')}
                  className={`p-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    featureOptimizer === 'quantum'
                      ? 'bg-violet-50 border-violet-400 text-violet-800 shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  QAOA (Quantum)
                </button>
                <button
                  type="button"
                  onClick={() => setFeatureOptimizer('classical')}
                  className={`p-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    featureOptimizer === 'classical'
                      ? 'bg-blue-50 border-blue-400 text-blue-800 shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Mutual Info
                </button>
              </div>
            </div>

            {/* Target Subset Size k */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex justify-between text-xs">
                <label className="font-semibold text-slate-700">Target Features (k)</label>
                <span className="font-mono text-blue-700 font-bold">{kFeatures} Features</span>
              </div>
              <input
                type="range"
                min={2}
                max={maxK}
                value={Math.min(kFeatures, maxK)}
                onChange={(e) => setKFeatures(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-500">
                <span>k=2</span>
                <span>k={maxK}</span>
              </div>
            </div>

            {/* Model Architecture */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">
                Classifier / Regressor Architecture
              </label>
              <select
                value={modelType}
                onChange={(e) => setModelType(e.target.value)}
                className="glass-input w-full px-3 py-2 text-xs font-mono cursor-pointer"
              >
                <option value="xgboost">XGBoost (Gradient Boosted Trees)</option>
                <option value="random_forest">Random Forest (Bagging Ensemble)</option>
                <option value="logistic_regression">Logistic / Ridge Regression</option>
              </select>
            </div>

            {/* HPO Optimizer */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">
                Hyperparameter Search (HPO)
              </label>
              <select
                value={hpoOptimizer}
                onChange={(e) => setHpoOptimizer(e.target.value)}
                className="glass-input w-full px-3 py-2 text-xs font-mono cursor-pointer"
              >
                <option value="classical">Optuna TPE (Bayesian Search)</option>
                <option value="quantum">QAOA 1-Hot QUBO (Quantum HPO)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Mathematical Hamiltonian Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-violet-700">
            <Atom className="w-4 h-4" />
            <h3 className="text-xs font-bold text-slate-900 font-mono uppercase tracking-wider">
              QUBO Hamiltonian
            </h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Combinatorial objective mapped to quadratic unconstrained binary optimization:
          </p>

          <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] space-y-1.5">
            <div className="text-slate-400">// Quadratic Cost Matrix:</div>
            <div className="text-violet-300">min xᵀ Q x = -∑ I(Xᵢ; Y) xᵢ</div>
            <div className="text-sky-300">+ λ ∑ |Corr(Xᵢ, Xⱼ)| xᵢ xⱼ</div>
            <div className="text-emerald-300">+ γ (∑ xᵢ - k)²</div>
          </div>

          <div className="pt-2 border-t border-slate-200 space-y-2 text-xs text-slate-600 font-mono">
            <div className="flex justify-between">
              <span>Backend Simulator:</span>
              <span className="text-blue-700 font-semibold">Qiskit Aer AerSimulator</span>
            </div>
            <div className="flex justify-between">
              <span>Parallel Validation:</span>
              <span className="text-emerald-700 font-semibold">Simulated Annealing</span>
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-Side Model Comparison Matrix */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-blue-600" />
              <h3 className="text-base font-display font-bold text-slate-900">
                Model Comparison Matrix ({datasetName})
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Train all 3 architectures on the active dataset to see which delivers the best
              validation score, then launch it in Inference Lab.
            </p>
          </div>
          <button
            onClick={handleCompareAllModels}
            disabled={isRunning || isComparing}
            className="btn-secondary text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 self-start sm:self-auto"
          >
            {isComparing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                <span>{compareProgress}</span>
              </>
            ) : (
              <>
                <GitCompare className="w-3.5 h-3.5 text-blue-600" />
                <span>{comparedModels.length > 0 ? 'Re-run Comparison' : 'Compare All 3 Models'}</span>
              </>
            )}
          </button>
        </div>

        {comparedModels.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 font-mono bg-slate-50/70">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Rank</th>
                  <th className="py-2.5 px-3 font-semibold">Architecture</th>
                  <th className="py-2.5 px-3 font-semibold">
                    {isRegression ? 'Validation R²' : 'Accuracy'}
                  </th>
                  <th className="py-2.5 px-3 font-semibold">
                    {isRegression ? 'Score' : 'ROC-AUC / F1'}
                  </th>
                  <th className="py-2.5 px-3 font-semibold">Train Time</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-mono">
                {comparedModels.map((row, idx) => (
                  <tr
                    key={row.modelType}
                    className={idx === 0 ? 'bg-emerald-50/50' : 'hover:bg-slate-50'}
                  >
                    <td className="py-3 px-3">
                      {idx === 0 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 font-semibold">
                          <Flame className="w-3 h-3 fill-current" />
                          #1 Best
                        </span>
                      ) : (
                        <span className="text-slate-500">#{idx + 1}</span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-sans font-semibold text-slate-900">
                      {row.label}
                      {row.modelId && (
                        <span className="ml-2 text-[11px] font-mono text-slate-400">
                          #{row.modelId}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-emerald-700 font-bold tabular-nums">
                      {(row.accuracy * 100).toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 text-blue-700 font-bold tabular-nums">
                      {((row.rocAuc ?? row.f1) * 100).toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 text-slate-500 tabular-nums">{row.timeSec}s</td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => onModelTrained?.(row.modelId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-sans font-semibold cursor-pointer transition-colors"
                      >
                        <span>Test in Inference Lab</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            Click <strong>Train &amp; Compare All Models</strong> above to benchmark XGBoost,
            Random Forest, and Logistic/Ridge Regression side-by-side on <strong>{datasetName}</strong>.
          </div>
        )}
      </div>

      {/* Latest Execution Report Card */}
      {latestJobResult && (
        <div className="bg-violet-50/60 border border-violet-200 rounded-2xl p-6 space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-violet-900 font-display font-bold text-sm">
              <Sparkles className="w-4 h-4 text-violet-600" />
              <span>
                Latest Optimization Summary ({latestJobResult.feature_selection?.optimizer || featureOptimizer})
              </span>
            </div>
            <span className="text-xs font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 font-semibold">
              Registered as Model #{latestJobResult.registered_model_version_id || 'Active'}
            </span>
          </div>

          {Array.isArray(latestJobResult.feature_selection?.selected_features) && (
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
              <div className="text-[11px] font-mono uppercase font-semibold text-slate-500">
                QUBO / AutoML Selected Feature Subset
              </div>
              <div className="flex flex-wrap gap-1.5">
                {latestJobResult.feature_selection.selected_features.map((feat: string) => (
                  <span
                    key={feat}
                    className="px-2.5 py-1 rounded-md bg-violet-50 border border-violet-200 text-violet-800 text-xs font-mono font-medium"
                  >
                    {feat}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Ranked Candidate Leaderboard */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <h3 className="text-base font-display font-bold text-slate-900">
              AutoML Ranked Candidate Leaderboard
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-500">
            {leaderboardData.total_candidates || 4} Evaluated Candidates
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500 font-mono bg-slate-50/70">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Rank</th>
                <th className="py-2.5 px-3 font-semibold">Model Candidate</th>
                <th className="py-2.5 px-3 font-semibold">Search Method</th>
                <th className="py-2.5 px-3 font-semibold">Accuracy</th>
                <th className="py-2.5 px-3 font-semibold">ROC-AUC</th>
                <th className="py-2.5 px-3 font-semibold">Execution Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-mono">
              {leaderboardData.leaderboard.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-3">
                    {idx === 0 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-semibold">
                        <Flame className="w-3.5 h-3.5 fill-current" />
                        #1 Best
                      </span>
                    ) : (
                      <span className="text-slate-500">#{item.rank || idx + 1}</span>
                    )}
                  </td>
                  <td className="py-3 px-3 font-semibold text-slate-900">{item.model_name}</td>
                  <td className="py-3 px-3 text-slate-600">{item.search_method}</td>
                  <td className="py-3 px-3 text-emerald-700 font-bold tabular-nums">
                    {(item.accuracy * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 text-blue-700 font-bold tabular-nums">
                    {(item.roc_auc * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 text-slate-500 tabular-nums">{item.execution_time_s}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
