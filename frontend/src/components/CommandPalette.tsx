import React, { useEffect, useMemo, useState } from 'react'
import {
  Search,
  LayoutDashboard,
  Atom,
  Network,
  Zap,
  Layers,
  ShieldCheck,
  Boxes,
  HelpCircle,
  ArrowRight,
  Command
} from 'lucide-react'
import { NavTab } from './Navbar'

interface CommandPaletteProps {
  isOpen: boolean
  onClose: () => void
  onSelectTab: (tab: NavTab) => void
  onOpenGuide: () => void
}

interface PaletteItem {
  id: string
  label: string
  description: string
  category: 'Navigation' | 'Quick Action'
  icon: React.ComponentType<{ className?: string }>
  action: () => void
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onSelectTab,
  onOpenGuide
}) => {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)

  const items: PaletteItem[] = useMemo(
    () => [
      {
        id: 'nav-overview',
        label: 'Overview & Dataset Ingestion',
        description: 'View KPIs, benchmark matrix, edge nodes, and upload CSV datasets',
        category: 'Navigation',
        icon: LayoutDashboard,
        action: () => onSelectTab('overview')
      },
      {
        id: 'nav-automl',
        label: 'Quantum AutoML Studio',
        description: 'Run QAOA QUBO feature selection and Optuna hyperparameter search',
        category: 'Navigation',
        icon: Atom,
        action: () => onSelectTab('automl-quantum')
      },
      {
        id: 'nav-federated',
        label: 'Federated Learning Studio',
        description: 'Simulate FedAvg rounds across Non-IID edge clients',
        category: 'Navigation',
        icon: Network,
        action: () => onSelectTab('federated')
      },
      {
        id: 'nav-predict',
        label: 'Live Inference Lab',
        description: 'Test real-time predictions with interactive feature sliders',
        category: 'Navigation',
        icon: Zap,
        action: () => onSelectTab('predict-lab')
      },
      {
        id: 'nav-explain',
        label: 'Trust & SHAP Explainability',
        description: 'Inspect TreeSHAP global importance and LIME local attributions',
        category: 'Navigation',
        icon: Layers,
        action: () => onSelectTab('explainability')
      },
      {
        id: 'nav-privacy',
        label: 'DP Security & Governance',
        description: 'Audit (ε, δ) privacy budget and Byzantine threat filters',
        category: 'Navigation',
        icon: ShieldCheck,
        action: () => onSelectTab('privacy-security')
      },
      {
        id: 'nav-registry',
        label: 'Model Registry & Staging',
        description: 'Inspect model artifacts and promote candidates to production',
        category: 'Navigation',
        icon: Boxes,
        action: () => onSelectTab('model-registry')
      },
      {
        id: 'action-guide',
        label: 'Open Platform Operator Guide',
        description: 'View architecture documentation and studio walkthrough',
        category: 'Quick Action',
        icon: HelpCircle,
        action: () => onOpenGuide()
      }
    ],
    [onSelectTab, onOpenGuide]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    )
  }, [items, query])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query, isOpen])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) =>
          filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
        )
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault()
        filtered[selectedIndex].action()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, filtered, selectedIndex, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-slate-900/40 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-modal overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to studio, view metrics, or run an action..."
            className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
          />
          <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-[11px] font-mono text-slate-500 bg-slate-100 border border-slate-200 rounded">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No matching studios or actions found.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon
              const isSelected = idx === selectedIndex
              return (
                <button
                  key={item.id}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    item.action()
                    onClose()
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{item.label}</div>
                      <div className="text-xs text-slate-500 truncate">{item.description}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-500">
                      {item.category}
                    </span>
                    {isSelected && <ArrowRight className="w-3.5 h-3.5 text-blue-600" />}
                  </div>
                </button>
              )
            })
          )}
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
          </div>
          <div className="flex items-center gap-1 font-mono">
            <Command className="w-3 h-3" />
            <span>K to toggle</span>
          </div>
        </div>
      </div>
    </div>
  )
}
