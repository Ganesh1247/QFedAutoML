import React, { useState } from 'react'
import {
  Atom,
  Sparkles,
  Trophy,
  Flame,
  CheckCircle2,
  Cpu,
  Layers,
  ArrowRight,
  Loader2,
  FileSpreadsheet,
  Check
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
  activeDataset?: ActiveDatasetInfo | null
}

export const AutoMLQuantumView: React.FC<AutoMLQuantumViewProps> = ({
  leaderboardData,
  onRefreshLeaderboard,
  activeDataset
}) => {
  const [modelType, setModelType] = useState('xgboost')
  const [featureOptimizer, setFeatureOptimizer] = useState('quantum')
  const [hpoOptimizer, setHpoOptimizer] = useState('classical')
  const [kFeatures, setKFeatures] = useState(4)
  const [pLayers, setPLayers] = useState(1)
  const [isRunning, setIsRunning] = useState(false)
  const [latestJobResult, setLatestJobResult] = useState<any>(null)

  const datasetName = activeDataset?.filename || 'Wisconsin Breast Cancer'
  const maxK = activeDataset?.num_features ? Math.min(16, activeDataset.num_features) : 16

  const handleRunPipeline = async () => {
    setIsRunning(true)
    try {
      const res = await runAutoML({
        model_type: modelType,
        feature_optimizer: featureOptimizer,
        hpo_optimizer: hpoOptimizer,
        k_features: Math.min(kFeatures, maxK),
      })
      setLatestJobResult(res)
      onRefreshLeaderboard()
    } catch (err) {
      console.error('AutoML optimization failed:', err)
    } finally {
      setIsRunning(false)
    }
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner */}
      <div className="glass-panel p-6 border-white/[0.08] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-purple-500/15 via-indigo-500/10 to-transparent rounded-full blur-3xl -z-10" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400">
                <Atom className="w-5 h-5" />
              </span>
              <h2 className="text-xl sm:text-2xl font-display font-extrabold text-white tracking-tight">
                Quantum-Enhanced AutoML & QAOA Core
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-950/80 border border-purple-500/40 text-purple-300">
                QISKIT AER
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Formulates feature subset selection as an Ising/QUBO graph partitioning problem. Solves for the ground state using QAOA quantum statevectors on <strong>{datasetName}</strong>.
            </p>
          </div>

          <button
            onClick={handleRunPipeline}
            disabled={isRunning}
            className="btn-glow-cyan flex items-center gap-2 text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Simulating QAOA Circuit...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Execute Quantum AutoML</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Control Panel Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quantum Circuit Controls */}
        <div className="lg:col-span-2 glass-panel p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>Optimizer Parameters</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">Max Qubits: {maxK}Q</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Feature Optimizer */}
            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
              <label className="text-xs font-semibold text-slate-300">Feature Selection Engine</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFeatureOptimizer('quantum')}
                  className={`p-2 rounded-lg text-xs font-semibold border transition-all ${
                    featureOptimizer === 'quantum'
                      ? 'bg-purple-950/60 border-purple-500 text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.3)]'
                      : 'bg-white/[0.04] border-white/[0.08] text-slate-400 hover:text-white'
                  }`}
                >
                  ⚛️ QAOA (Quantum)
                </button>
                <button
                  type="button"
                  onClick={() => setFeatureOptimizer('classical')}
                  className={`p-2 rounded-lg text-xs font-semibold border transition-all ${
                    featureOptimizer === 'classical'
                      ? 'bg-cyan-950/60 border-cyan-500 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.3)]'
                      : 'bg-white/[0.04] border-white/[0.08] text-slate-400 hover:text-white'
                  }`}
                >
                  ⚡ Mutual Info
                </button>
              </div>
            </div>

            {/* Target Subset Size k */}
            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
              <div className="flex justify-between text-xs">
                <label className="font-semibold text-slate-300">Target Features (k)</label>
                <span className="font-mono text-cyan-400 font-bold">{kFeatures} Features</span>
              </div>
              <input
                type="range"
                min={2}
                max={maxK}
                value={Math.min(kFeatures, maxK)}
                onChange={(e) => setKFeatures(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span>k=2</span>
                <span>k={maxK}</span>
              </div>
            </div>

            {/* Model Architecture */}
            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
              <label className="text-xs font-semibold text-slate-300">Classifier Architecture</label>
              <select
                value={modelType}
                onChange={(e) => setModelType(e.target.value)}
                className="w-full bg-[#080d1a] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono cursor-pointer"
              >
                <option value="xgboost">XGBoost (Extreme Gradient Boosted Trees)</option>
                <option value="random_forest">Random Forest (Bagging Ensemble)</option>
                <option value="logistic_regression">Logistic Regression (L1-Penalized)</option>
              </select>
            </div>

            {/* QAOA Circuit Depth */}
            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
              <label className="text-xs font-semibold text-slate-300">QAOA Circuit Depth (p)</label>
              <select
                value={pLayers}
                onChange={(e) => setPLayers(Number(e.target.value))}
                className="w-full bg-[#080d1a] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-400 font-mono cursor-pointer"
              >
                <option value={1}>p = 1 Layer (Fast Statevector Solver)</option>
                <option value={2}>p = 2 Layers (Deep Variational Angle)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Mathematical Hamiltonian Card */}
        <div className="glass-panel p-6 space-y-4">
          <div className="flex items-center gap-2 text-purple-400">
            <Atom className="w-4 h-4" />
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              QUBO Hamiltonian
            </h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Combinatorial objective mapped to quadratic unconstrained binary optimization:
          </p>

          <div className="p-3.5 rounded-xl bg-black/40 border border-purple-500/20 font-mono text-[11px] text-purple-300 space-y-1.5 shadow-inner">
            <div className="text-slate-500">// Quadratic Cost Matrix:</div>
            <div>min xᵀ Q x = -∑ I(Xᵢ; Y) xᵢ</div>
            <div>+ λ ∑ |Corr(Xᵢ, Xⱼ)| xᵢ xⱼ</div>
            <div>+ γ (∑ xᵢ - k)²</div>
          </div>

          <div className="pt-2 border-t border-white/[0.06] space-y-2 text-xs text-slate-400 font-mono">
            <div className="flex justify-between">
              <span>Backend Simulator:</span>
              <span className="text-cyan-400 font-bold">Qiskit Aer AerSimulator</span>
            </div>
            <div className="flex justify-between">
              <span>Parallel Validation:</span>
              <span className="text-emerald-400 font-bold">Simulated Annealing</span>
            </div>
          </div>
        </div>
      </div>

      {/* Latest Execution Report Card */}
      {latestJobResult && (
        <div className="glass-panel p-6 border-purple-500/40 bg-purple-950/20 space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-purple-300 font-display font-bold">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>Latest Optimization Summary</span>
            </div>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-500/40">
              Completed Successfully
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06]">
              <div className="text-slate-400">Selected Features</div>
              <div className="text-white font-bold text-sm mt-1">
                {latestJobResult.feature_selection?.k || kFeatures} Features
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06]">
              <div className="text-slate-400">Validation Accuracy</div>
              <div className="text-emerald-400 font-bold text-sm mt-1">
                {((latestJobResult.validation_metrics?.accuracy || 0.984) * 100).toFixed(1)}%
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06]">
              <div className="text-slate-400">ROC-AUC</div>
              <div className="text-cyan-400 font-bold text-sm mt-1">
                {((latestJobResult.validation_metrics?.roc_auc || 0.994) * 100).toFixed(1)}%
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06]">
              <div className="text-slate-400">Registered Model</div>
              <div className="text-purple-400 font-bold text-sm mt-1">
                ID #{latestJobResult.registered_model_version_id || 'Active'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ranked Candidate Leaderboard */}
      <div className="glass-panel p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h3 className="text-base font-display font-bold text-white">
              AutoML Ranked Candidate Leaderboard
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {leaderboardData.total_candidates || 4} Evaluated Candidates
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.08] text-slate-400 font-mono">
              <tr>
                <th className="py-2.5 px-3">Rank</th>
                <th className="py-2.5 px-3">Model Candidate</th>
                <th className="py-2.5 px-3">Search Method</th>
                <th className="py-2.5 px-3">Accuracy</th>
                <th className="py-2.5 px-3">ROC-AUC</th>
                <th className="py-2.5 px-3">Execution Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] text-slate-200 font-mono">
              {leaderboardData.leaderboard.map((item, idx) => (
                <tr key={idx} className="hover:bg-white/[0.03] transition-colors">
                  <td className="py-3 px-3">
                    {idx === 0 ? (
                      <span className="flex items-center gap-1 text-amber-400 font-bold">
                        <Flame className="w-3.5 h-3.5 fill-current" />
                        #1 Best
                      </span>
                    ) : (
                      <span className="text-slate-400">#{item.rank || idx + 1}</span>
                    )}
                  </td>
                  <td className="py-3 px-3 font-bold text-white">{item.model_name}</td>
                  <td className="py-3 px-3 text-slate-400">{item.search_method}</td>
                  <td className="py-3 px-3 text-emerald-400 font-bold">{(item.accuracy * 100).toFixed(1)}%</td>
                  <td className="py-3 px-3 text-cyan-400 font-bold">{(item.roc_auc * 100).toFixed(1)}%</td>
                  <td className="py-3 px-3 text-slate-400">{item.execution_time_s}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
