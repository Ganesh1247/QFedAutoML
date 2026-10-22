import React from 'react'
import {
  Sparkles,
  FileSpreadsheet,
  HelpCircle,
  Database,
  LayoutDashboard,
  Atom,
  Network,
  Zap,
  Boxes,
  Cpu,
  Layers,
  ShieldCheck,
  ChevronRight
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
}

export const Navbar: React.FC<NavbarProps> = ({
  systemStatus,
  activeDataset,
  activeTab,
  onSelectTab,
  onOpenGuide
}) => {
  const isCustomDataset = activeDataset?.source === 'user_upload'
  const datasetName = activeDataset?.filename || 'Wisconsin Breast Cancer'
  const targetCol = activeDataset?.target_column || 'diagnosis'
  const numFeatures = activeDataset?.num_features || 30

  const navItems: {
    id: NavTab
    label: string
    icon: React.ComponentType<{ className?: string }>
    badge?: string
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'automl-quantum', label: 'Quantum AutoML', icon: Atom, badge: 'QAOA' },
    { id: 'federated', label: 'Federated Studio', icon: Network, badge: 'FedAvg' },
    { id: 'predict-lab', label: 'Inference Lab', icon: Zap, badge: 'Live' },
    { id: 'explainability', label: 'Trust & SHAP', icon: Layers },
    { id: 'privacy-security', label: 'DP Security', icon: ShieldCheck },
    { id: 'model-registry', label: 'Model Registry', icon: Boxes },
  ]

  return (
    <header className="sticky top-0 z-40 w-full bg-[#070b16]/90 backdrop-blur-xl border-b border-white/[0.08] shadow-[0_4px_24px_rgba(0,0,0,0.5)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="relative w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 via-indigo-500 to-purple-600 p-[1px] shadow-[0_0_20px_rgba(6,182,212,0.4)]">
            <div className="w-full h-full bg-[#080d1a] rounded-[11px] flex items-center justify-center">
              <Atom className="w-5 h-5 text-cyan-400 animate-spin-slow" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-extrabold text-base tracking-tight text-white flex items-center">
                QFed<span className="bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">AutoML</span>
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-500/40 text-cyan-300">
                v{systemStatus.version || '0.1.0'}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 hidden sm:block">Quantum-Enhanced Federated ML Engine</p>
          </div>
        </div>

        {/* Center: Sleek Segmented Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.06] shadow-inner">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/20 via-indigo-500/20 to-purple-500/20 text-white border border-cyan-500/40 shadow-[0_0_12px_rgba(6,182,212,0.25)] font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.badge && (
                  <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded-full border ${
                    isActive
                      ? 'bg-cyan-950 text-cyan-300 border-cyan-600'
                      : 'bg-white/[0.05] text-slate-500 border-white/[0.08]'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Right Status Cluster: Dataset Pill + System Status + Guide */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Active Dataset Pill */}
          <div
            onClick={() => onSelectTab('overview')}
            title="Click to view or upload datasets"
            className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono border transition-all cursor-pointer ${
              isCustomDataset
                ? 'bg-purple-950/50 border-purple-500/40 text-purple-200 hover:border-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.15)]'
                : 'bg-slate-900/70 border-slate-700/60 text-slate-300 hover:border-cyan-500/50'
            }`}
          >
            <FileSpreadsheet className={`w-3.5 h-3.5 ${isCustomDataset ? 'text-purple-400' : 'text-cyan-400'}`} />
            <span className="font-semibold text-white max-w-[130px] truncate" title={datasetName}>
              {datasetName}
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-[11px] text-cyan-300 font-semibold">{numFeatures}F</span>
          </div>

          {/* Quantum Backend Badge */}
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-950/30 border border-cyan-500/30 text-xs font-mono text-cyan-300">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-[11px]">{systemStatus.quantum_backend || 'Qiskit QAOA'}</span>
          </div>

          {/* Guide Button */}
          <button
            onClick={onOpenGuide}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-xs text-slate-200 transition-all cursor-pointer shadow-sm"
            title="Open Quickstart Guide"
          >
            <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline font-medium">Guide</span>
          </button>
        </div>

      </div>

      {/* Mobile Nav Tabs Bar (for smaller screens) */}
      <div className="flex md:hidden overflow-x-auto px-4 py-2 gap-1 border-t border-white/[0.06] bg-[#050811]/90">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>
    </header>
  )
}
