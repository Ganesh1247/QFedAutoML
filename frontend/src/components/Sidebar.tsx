import React from 'react'
import {
  LayoutDashboard,
  Atom,
  Network,
  Zap,
  Layers,
  ShieldCheck,
  Boxes,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  X
} from 'lucide-react'
import { NavTab } from './Navbar'
import { ActiveDatasetInfo } from '../services/api'

interface SidebarProps {
  activeTab: NavTab
  onSelectTab: (tab: NavTab) => void
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
  activeDataset?: ActiveDatasetInfo | null
  systemStatus?: {
    status?: string
    version?: string
    quantum_backend?: string
  }
  onOpenGuide: () => void
}

interface NavGroup {
  title: string
  items: {
    id: NavTab
    label: string
    icon: React.ComponentType<{ className?: string }>
    badge?: string
  }[]
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  activeDataset,
  systemStatus,
  onOpenGuide
}) => {
  const navGroups: NavGroup[] = [
    {
      title: 'Workspace',
      items: [
        { id: 'overview', label: 'Overview & Data', icon: LayoutDashboard },
        { id: 'predict-lab', label: 'Inference Lab', icon: Zap, badge: 'Live' }
      ]
    },
    {
      title: 'Optimization & Training',
      items: [
        { id: 'automl-quantum', label: 'Quantum AutoML', icon: Atom, badge: 'QAOA' },
        { id: 'federated', label: 'Federated Studio', icon: Network, badge: 'FedAvg' }
      ]
    },
    {
      title: 'Governance & Registry',
      items: [
        { id: 'explainability', label: 'Trust & SHAP', icon: Layers },
        { id: 'privacy-security', label: 'DP Security', icon: ShieldCheck },
        { id: 'model-registry', label: 'Model Registry', icon: Boxes }
      ]
    }
  ]

  const datasetName = activeDataset?.filename || 'Wisconsin Breast Cancer'
  const numFeatures = activeDataset?.num_features || 30

  const renderNavContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 shrink-0">
        <div
          onClick={() => {
            onSelectTab('overview')
            if (isMobile) onCloseMobile()
          }}
          className="flex items-center gap-2.5 cursor-pointer min-w-0"
        >
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0 shadow-sm">
            <Atom className="w-4 h-4 text-white" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display font-bold text-sm tracking-tight text-slate-900">
                  QFedAutoML
                </span>
                <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                  v{systemStatus?.version || '0.1.0'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate">Federated ML Suite</p>
            </div>
          )}
        </div>

        {isMobile ? (
          <button
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {(!collapsed || isMobile) && (
              <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectTab(item.id)
                    if (isMobile) onCloseMobile()
                  }}
                  title={collapsed && !isMobile ? item.label : undefined}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-blue-600' : 'text-slate-400'
                      }`}
                    />
                    {(!collapsed || isMobile) && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </div>
                  {(!collapsed || isMobile) && item.badge && (
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-medium ${
                        isActive
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>

      {/* Bottom Active Dataset & Guide Card */}
      <div className="p-3 border-t border-slate-200 space-y-2 shrink-0">
        {(!collapsed || isMobile) && (
          <div
            onClick={() => {
              onSelectTab('overview')
              if (isMobile) onCloseMobile()
            }}
            className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-slate-300 cursor-pointer transition-colors"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500 mb-0.5">
              <span>Active Dataset</span>
              <span className="font-mono text-blue-600 font-semibold">{numFeatures}F</span>
            </div>
            <div className="text-xs font-semibold text-slate-800 truncate" title={datasetName}>
              {datasetName}
            </div>
          </div>
        )}

        <button
          onClick={() => {
            onOpenGuide()
            if (isMobile) onCloseMobile()
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          {(!collapsed || isMobile) && <span>Operator Guide</span>}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-[68px]' : 'w-64'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10 shadow-xl">
            {renderNavContent(true)}
          </div>
        </div>
      )}
    </>
  )
}
