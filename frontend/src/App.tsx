import React, { useEffect, useState, useCallback } from 'react'
import {
  Navbar,
  NavTab
} from './components/Navbar'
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
import {
  Sparkles,
  HelpCircle,
  ShieldCheck,
  Atom,
  Server,
  Zap,
  CheckCircle2
} from 'lucide-react'

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('predict-lab')
  const [isGuideOpen, setIsGuideOpen] = useState(false)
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

  const loadModels = useCallback(() => {
    fetchModels()
      .then((data) => setModels(data))
      .catch(() => {})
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

  return (
    <div className="min-h-screen flex flex-col bg-[#060913] text-slate-100 selection:bg-cyan-500 selection:text-black">
      {/* Top Glass Navbar */}
      <Navbar
        systemStatus={systemStatus}
        activeDataset={activeDataset}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenGuide={() => setIsGuideOpen(true)}
      />

      {/* Main Content Area - Cleanly spaced, never overlapped */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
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

      {/* Professional Footer - Natural page flow, NOT covering content */}
      <footer className="w-full border-t border-white/[0.08] bg-[#050812]/90 backdrop-blur-xl py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              <span className="font-mono text-slate-300 font-semibold">FastAPI Engine Online</span>
            </div>
            <span className="text-slate-600">•</span>
            <div className="flex items-center gap-1.5 text-cyan-300 font-mono">
              <Atom className="w-3.5 h-3.5" />
              <span>Qiskit Aer QAOA</span>
            </div>
            <span className="text-slate-600 hidden md:inline">•</span>
            <div className="hidden md:flex items-center gap-1.5 text-purple-300 font-mono">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>DP-SGD ε=1.42</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsGuideOpen(true)}
              className="text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Quickstart Guide</span>
            </button>
            <span className="text-slate-600">•</span>
            <span className="font-mono text-[11px] text-slate-400">
              QFedAutoML Production Suite
            </span>
          </div>
        </div>
      </footer>

      {/* Quickstart Operator Guide Modal */}
      <SimpleGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />
    </div>
  )
}

export default App
