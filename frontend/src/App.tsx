import React, { useEffect, useState, useCallback } from 'react'
import { Navbar, NavTab } from './components/Navbar'
import { Sidebar } from './components/Sidebar'
import { CommandPalette } from './components/CommandPalette'
import { OverviewView } from './components/OverviewView'
import { AutoMLQuantumView } from './components/AutoMLQuantumView'
import { FederatedView } from './components/FederatedView'
import { PredictLabView } from './components/PredictLabView'
import { ExplainabilityView } from './components/ExplainabilityView'
import { PrivacySecurityView } from './components/PrivacySecurityView'
import { ModelRegistryView } from './components/ModelRegistryView'
import { SimpleGuideModal } from './components/SimpleGuideModal'
import {
  fetchSystemHealth,
  fetchClients,
  fetchModels,
  fetchLeaderboard,
  fetchActiveDataset,
  ActiveDatasetInfo
} from './services/api'
import { EdgeClient, ModelVersion, LeaderboardCandidate } from './types'
import { HelpCircle, ShieldCheck, Atom } from 'lucide-react'

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('overview')
  const [selectedPredictModelId, setSelectedPredictModelId] = useState<number | undefined>(undefined)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isGuideOpen, setIsGuideOpen] = useState(false)
  const [isPaletteOpen, setIsPaletteOpen] = useState(false)

  const [systemStatus, setSystemStatus] = useState<any>({
    status: 'healthy',
    database: 'connected',
    version: '0.1.0',
    quantum_backend: 'qiskit_aer'
  })
  const [activeDataset, setActiveDataset] = useState<ActiveDatasetInfo | null>(null)
  const [clients, setClients] = useState<EdgeClient[]>([])
  const [models, setModels] = useState<ModelVersion[]>([])
  const [leaderboardData, setLeaderboardData] = useState<{
    total_candidates: number
    best_candidate: any
    leaderboard: LeaderboardCandidate[]
  }>({
    total_candidates: 0,
    best_candidate: null,
    leaderboard: []
  })

  const loadActiveDataset = useCallback(() => {
    fetchActiveDataset()
      .then((data) => setActiveDataset(data))
      .catch(() => setActiveDataset(null))
  }, [])

  const loadModels = useCallback(async () => {
    try {
      const data = await fetchModels()
      setModels(data)
      return data
    } catch {
      return []
    }
  }, [])

  const loadLeaderboard = useCallback(() => {
    fetchLeaderboard()
      .then((data) => setLeaderboardData(data))
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchSystemHealth().then(setSystemStatus).catch(() => {})
    fetchClients().then(setClients).catch(() => {})
    loadModels()
    loadLeaderboard()
    loadActiveDataset()
  }, [loadActiveDataset, loadModels, loadLeaderboard])

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsPaletteOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Left Navigation Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        activeDataset={activeDataset}
        systemStatus={systemStatus}
        onOpenGuide={() => setIsGuideOpen(true)}
      />

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          systemStatus={systemStatus}
          activeDataset={activeDataset}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenGuide={() => setIsGuideOpen(true)}
          onOpenCommandPalette={() => setIsPaletteOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeTab === 'overview' && (
            <OverviewView
              clients={clients}
              models={models}
              onNavigate={setActiveTab}
              onDatasetChange={loadActiveDataset}
            />
          )}

          {activeTab === 'automl-quantum' && (
            <AutoMLQuantumView
              leaderboardData={leaderboardData}
              onRefreshLeaderboard={loadLeaderboard}
              onRefreshModels={loadModels}
              onModelTrained={async (modelId) => {
                await loadModels()
                if (modelId) setSelectedPredictModelId(modelId)
                setActiveTab('predict-lab')
              }}
              activeDataset={activeDataset}
            />
          )}

          {activeTab === 'federated' && (
            <FederatedView
              clients={clients}
              activeDataset={activeDataset}
            />
          )}

          {activeTab === 'predict-lab' && (
            <PredictLabView
              models={models}
              activeDataset={activeDataset}
              initialModelId={selectedPredictModelId}
            />
          )}

          {activeTab === 'explainability' && (
            <ExplainabilityView
              models={models}
              activeDataset={activeDataset}
            />
          )}

          {activeTab === 'privacy-security' && (
            <PrivacySecurityView
              clients={clients}
            />
          )}

          {activeTab === 'model-registry' && (
            <ModelRegistryView
              models={models}
              onRefreshModels={loadModels}
            />
          )}
        </main>

        {/* Clean Light Footer */}
        <footer className="w-full border-t border-slate-200 bg-white py-4 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="font-mono text-slate-700 font-medium">FastAPI Engine Online</span>
              </div>
              <span className="text-slate-300">•</span>
              <div className="flex items-center gap-1.5 text-violet-700 font-mono">
                <Atom className="w-3.5 h-3.5" />
                <span>Qiskit Aer QAOA</span>
              </div>
              <span className="text-slate-300 hidden md:inline">•</span>
              <div className="hidden md:flex items-center gap-1.5 text-blue-700 font-mono">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>DP-SGD ε=1.42</span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsGuideOpen(true)}
                className="text-slate-500 hover:text-blue-600 transition-colors cursor-pointer flex items-center gap-1"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Quickstart Guide</span>
              </button>
              <span className="text-slate-300">•</span>
              <span className="font-mono text-[11px] text-slate-500">
                QFedAutoML Suite
              </span>
            </div>
          </div>
        </footer>
      </div>

      {/* Quickstart Operator Guide Modal */}
      <SimpleGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />

      {/* Command Palette (Ctrl+K) */}
      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        onSelectTab={setActiveTab}
        onOpenGuide={() => setIsGuideOpen(true)}
      />
    </div>
  )
}

export default App
