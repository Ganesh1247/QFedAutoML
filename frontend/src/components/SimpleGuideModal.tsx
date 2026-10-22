import React from 'react'
import {
  X,
  Sparkles,
  Database,
  Users,
  Atom,
  Sliders,
  Shield,
  Zap,
  CheckCircle2,
  HelpCircle,
  FileSpreadsheet,
  Boxes
} from 'lucide-react'
import { playTactileClick } from '../services/sound'

interface SimpleGuideModalProps {
  isOpen: boolean
  onClose: () => void
}

export const SimpleGuideModal: React.FC<SimpleGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null

  const handleClose = () => {
    playTactileClick('button')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-fadeIn">
      <div className="glass-panel max-w-3xl w-full max-h-[85vh] overflow-y-auto shadow-[0_25px_70px_rgba(0,0,0,0.8)] flex flex-col relative border border-white/[0.12] rounded-2xl">
        {/* Modal Header */}
        <div className="p-6 border-b border-white/[0.08] flex items-center justify-between sticky top-0 bg-[#070b16]/95 backdrop-blur-xl z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500/20 via-indigo-500/20 to-purple-500/20 border border-cyan-500/30 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.2)]">
              <HelpCircle className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-display font-bold text-white tracking-wide">
                  QFedAutoML Platform Guide
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 font-semibold">
                  OPERATOR MANUAL
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Hybrid Quantum-Classical Federated Machine Learning
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="btn-glass p-2 text-slate-400 hover:text-white cursor-pointer rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 text-xs text-slate-300 font-sans">
          {/* Main Idea */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-cyan-950/40 to-indigo-950/40 border border-cyan-500/30 space-y-2">
            <div className="font-semibold text-cyan-300 text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Core Architecture Concept</span>
            </div>
            <p className="leading-relaxed text-slate-300 text-xs font-normal">
              <strong>QFedAutoML</strong> coordinates distributed Machine Learning across edge nodes without centralizing raw training data. It combines <strong>Qiskit Aer Quantum QAOA</strong> for combinatorial QUBO feature selection with classical PyTorch training, Differential Privacy (DP-SGD), and real-time model serving.
            </p>
          </div>

          {/* Section Breakdown Grid */}
          <div className="space-y-3">
            <h3 className="font-bold text-slate-200 uppercase tracking-wider text-xs font-mono">
              Functional Workspace Sections
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* 1. Overview */}
              <div className="glass-card p-4 space-y-1.5">
                <div className="font-bold text-cyan-300 flex items-center gap-2 font-mono">
                  <FileSpreadsheet className="w-4 h-4 text-cyan-400" />
                  <span>1. Overview & Dataset Port</span>
                </div>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Upload any CSV dataset, select classification target columns, inspect sample statistics, or restore the default starter dataset.
                </p>
              </div>

              {/* 2. Quantum AutoML */}
              <div className="glass-card p-4 space-y-1.5">
                <div className="font-bold text-purple-300 flex items-center gap-2 font-mono">
                  <Atom className="w-4 h-4 text-purple-400" />
                  <span>2. Quantum & AutoML Core</span>
                </div>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Formulate Ising QUBO feature selection problems solved on simulated Qiskit Aer quantum circuits with COBYLA variational optimization.
                </p>
              </div>

              {/* 3. Federated Studio */}
              <div className="glass-card p-4 space-y-1.5">
                <div className="font-bold text-blue-300 flex items-center gap-2 font-mono">
                  <Users className="w-4 h-4 text-blue-400" />
                  <span>3. Federated Learning Studio</span>
                </div>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Simulate decentralized edge training rounds, monitor loss and accuracy convergence, and inspect Dirichlet Non-IID edge node metrics.
                </p>
              </div>

              {/* 4. Inference Lab */}
              <div className="glass-card p-4 space-y-1.5">
                <div className="font-bold text-amber-300 flex items-center gap-2 font-mono">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>4. Inference & Predict Lab</span>
                </div>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Test predictions on live dataset inputs with interactive sliders, sub-millisecond latency auditing, and class probability distributions.
                </p>
              </div>

              {/* 5. Model Registry */}
              <div className="glass-card p-4 space-y-1.5 md:col-span-2">
                <div className="font-bold text-emerald-300 flex items-center gap-2 font-mono">
                  <Boxes className="w-4 h-4 text-emerald-400" />
                  <span>5. Model Registry & Production Staging</span>
                </div>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Inspect immutable saved model artifacts, validation scorecards (accuracy, ROC-AUC, F1), and promote top models to active production serving.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              onClick={handleClose}
              className="btn-glow-cyan px-5 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Close Guide
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
