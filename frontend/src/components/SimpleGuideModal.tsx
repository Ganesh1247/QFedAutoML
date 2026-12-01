import React from 'react'
import {
  X,
  Sparkles,
  Users,
  Atom,
  Zap,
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn"
      onClick={handleClose}
    >
      <div
        className="bg-white max-w-3xl w-full max-h-[85vh] overflow-y-auto shadow-modal flex flex-col relative border border-slate-200 rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center">
              <HelpCircle className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-display font-bold text-slate-900">
                  QFedAutoML Platform Guide
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 font-semibold">
                  OPERATOR MANUAL
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Hybrid Quantum-Classical Federated Machine Learning
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 text-xs text-slate-600">
          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1.5">
            <div className="font-semibold text-blue-900 text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Core Architecture Concept</span>
            </div>
            <p className="leading-relaxed text-slate-700 text-xs">
              <strong className="text-slate-900">QFedAutoML</strong> coordinates distributed Machine
              Learning across edge nodes without centralizing raw training data. It combines{' '}
              <strong className="text-slate-900">Qiskit Aer Quantum QAOA</strong> for combinatorial
              QUBO feature selection with classical PyTorch training, Differential Privacy (DP-SGD),
              and real-time model serving.
            </p>
          </div>

          {/* Section Breakdown Grid */}
          <div className="space-y-3">
            <h3 className="font-semibold text-slate-900 uppercase tracking-wider text-[11px] font-mono">
              Functional Workspace Sections
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-semibold text-slate-900 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-blue-600" />
                  <span>1. Overview &amp; Dataset Port</span>
                </div>
                <p className="text-slate-600 text-xs leading-relaxed">
                  Upload any CSV dataset, select classification target columns, inspect sample
                  statistics, or restore the default starter dataset.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-semibold text-slate-900 flex items-center gap-2">
                  <Atom className="w-4 h-4 text-violet-600" />
                  <span>2. Quantum &amp; AutoML Core</span>
                </div>
                <p className="text-slate-600 text-xs leading-relaxed">
                  Formulate Ising QUBO feature selection problems solved on simulated Qiskit Aer
                  quantum circuits with COBYLA variational optimization.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-semibold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-600" />
                  <span>3. Federated Learning Studio</span>
                </div>
                <p className="text-slate-600 text-xs leading-relaxed">
                  Simulate decentralized edge training rounds, monitor loss and accuracy
                  convergence, and inspect Dirichlet Non-IID edge node metrics.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-semibold text-slate-900 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-600" />
                  <span>4. Inference &amp; Predict Lab</span>
                </div>
                <p className="text-slate-600 text-xs leading-relaxed">
                  Test predictions on live dataset inputs with interactive sliders, sub-millisecond
                  latency auditing, and class probability distributions.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 md:col-span-2">
                <div className="font-semibold text-slate-900 flex items-center gap-2">
                  <Boxes className="w-4 h-4 text-emerald-600" />
                  <span>5. Model Registry &amp; Production Staging</span>
                </div>
                <p className="text-slate-600 text-xs leading-relaxed">
                  Inspect immutable saved model artifacts, validation scorecards (accuracy, ROC-AUC,
                  F1), and promote top models to active production serving.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              onClick={handleClose}
              className="btn-primary px-5 py-2 text-xs font-semibold cursor-pointer"
            >
              Close Guide
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
