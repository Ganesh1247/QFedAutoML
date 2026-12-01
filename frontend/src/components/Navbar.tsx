import React from 'react'
import {
  FileSpreadsheet,
  HelpCircle,
  Search,
  Menu,
  ChevronRight,
  Command
} from 'lucide-react'
import { ActiveDatasetInfo } from '../services/api'

export type NavTab =
  | 'overview'
  | 'automl-quantum'
  | 'federated'
  | 'predict-lab'
  | 'explainability'
  | 'privacy-security'
  | 'model-registry'

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Executive Overview & Dataset Ingestion',
    subtitle: 'Platform KPIs, benchmark tiers, edge mesh & CSV ingestion'
  },
  'automl-quantum': {
    title: 'Quantum AutoML Studio',
    subtitle: 'Qiskit Aer QAOA QUBO feature selection & Optuna HPO'
  },
  federated: {
    title: 'Federated Learning Studio',
    subtitle: 'Decentralized FedAvg round simulation & client convergence'
  },
  'predict-lab': {
    title: 'Live Inference Lab',
    subtitle: 'Real-time diagnostic inference & feature perturbation'
  },
  explainability: {
    title: 'Trust & SHAP Explainability',
    subtitle: 'Global TreeSHAP feature attribution & LIME inspection'
  },
  'privacy-security': {
    title: 'DP Security & Governance',
    subtitle: 'Moments Accountant (ε, δ) budget & Byzantine filtering'
  },
  'model-registry': {
    title: 'Model Registry & Staging',
    subtitle: 'Immutable model artifacts & production promotion'
  }
}

interface NavbarProps {
  systemStatus: {
    status?: string
    database?: string
    version?: string
    quantum_backend?: string
  }
  activeDataset?: ActiveDatasetInfo | null
  activeTab: NavTab
  onSelectTab: (tab: NavTab) => void
  onOpenGuide?: () => void
  onOpenCommandPalette?: () => void
  onOpenMobileMenu?: () => void
}

export const Navbar: React.FC<NavbarProps> = ({
  systemStatus,
  activeDataset,
  activeTab,
  onSelectTab,
  onOpenGuide,
  onOpenCommandPalette,
  onOpenMobileMenu
}) => {
  const isCustomDataset = activeDataset?.source === 'user_upload'
  const datasetName = activeDataset?.filename || 'Wisconsin Breast Cancer'
  const numFeatures = activeDataset?.num_features || 30
  const currentMeta = TAB_TITLES[activeTab]

  return (
    <header className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Mobile Menu + Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200"
            aria-label="Open navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="hidden sm:inline">QFedAutoML</span>
              <ChevronRight className="w-3.5 h-3.5 hidden sm:inline text-slate-400" />
              <span className="font-semibold text-slate-900 text-sm truncate">
                {currentMeta.title}
              </span>
            </div>
            <p className="text-xs text-slate-500 truncate hidden md:block">
              {currentMeta.subtitle}
            </p>
          </div>
        </div>

        {/* Right: Command Search, Dataset Pill, Backend Status, Guide */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Quick Jump / Command Palette Trigger */}
          <button
            onClick={onOpenCommandPalette}
            className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs text-slate-500 transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span>Quick jump...</span>
            <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono bg-white border border-slate-200 rounded text-slate-500">
              <Command className="w-2.5 h-2.5" />K
            </kbd>
          </button>

          {/* Active Dataset Pill */}
          <button
            onClick={() => onSelectTab('overview')}
            title="Click to manage datasets"
            className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
              isCustomDataset
                ? 'bg-violet-50 border-violet-200 text-violet-800 hover:bg-violet-100/70'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <FileSpreadsheet
              className={`w-3.5 h-3.5 ${isCustomDataset ? 'text-violet-600' : 'text-blue-600'}`}
            />
            <span className="font-medium max-w-[140px] truncate">{datasetName}</span>
            <span className="text-slate-300">|</span>
            <span className="font-mono text-[11px] font-semibold text-blue-600">
              {numFeatures}F
            </span>
          </button>

          {/* Quantum Backend Status */}
          <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-mono text-emerald-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-[11px] font-medium">
              {systemStatus.quantum_backend || 'qiskit_aer'}
            </span>
          </div>

          {/* Guide Button */}
          <button
            onClick={onOpenGuide}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 transition-colors cursor-pointer shadow-2xs"
            title="Open Operator Guide"
          >
            <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
            <span className="hidden sm:inline">Guide</span>
          </button>
        </div>
      </div>
    </header>
  )
}
