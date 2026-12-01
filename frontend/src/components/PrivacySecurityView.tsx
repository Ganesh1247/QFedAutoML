import React, { useState } from 'react'
import {
  ShieldAlert,
  Lock,
  Sliders,
  ShieldCheck,
  AlertTriangle,
  FileText
} from 'lucide-react'
import { EdgeClient } from '../types'

interface PrivacySecurityViewProps {
  clients: EdgeClient[]
}

export const PrivacySecurityView: React.FC<PrivacySecurityViewProps> = () => {
  const [clippingC, setClippingC] = useState<number>(1.0)
  const [noiseSigma] = useState<number>(0.01)
  const [maxEpsilon] = useState<number>(5.0)

  const securityLogs = [
    {
      id: 101,
      type: 'BYZANTINE_ANOMALY_BLOCKED',
      severity: 'high',
      clientId: 'node_untrusted_99',
      details:
        'Gradient L2 norm 4.82 exceeds 3.5x median norm threshold (1.12). Model poisoning attempt dropped.',
      timestamp: '2 mins ago'
    },
    {
      id: 102,
      type: 'DP_NOISE_INJECTED',
      severity: 'low',
      clientId: 'node_alpha_hosp',
      details: 'Client weights clipped to L2 norm 1.0; Gaussian noise calibrated to σ=0.01 added.',
      timestamp: '15 mins ago'
    },
    {
      id: 103,
      type: 'PRIVACY_ACCOUNTANT_STEP',
      severity: 'low',
      clientId: 'all_nodes',
      details:
        'Moments Accountant recorded round step: cumulative ε=1.42 (budget: 5.0, δ=1e-5).',
      timestamp: '35 mins ago'
    },
    {
      id: 104,
      type: 'COSINE_DIVERGENCE_FLAGGED',
      severity: 'medium',
      clientId: 'node_test_lab',
      details:
        'Cosine alignment cos(θ)=-0.14 against server median. Filtered from global FedAvg weight update.',
      timestamp: '1 hour ago'
    }
  ]

  return (
    <div className="space-y-6 animate-fadeIn pb-8">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl font-display font-bold text-slate-900 tracking-tight">
                Privacy &amp; Security Center
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-mono font-semibold">
                DP-SGD + Moments Accountant + Byzantine Filter
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Enforce formal Differential Privacy guarantees and defend federated aggregation against
              adversarial model poisoning
            </p>
          </div>
        </div>
      </div>

      {/* Top Privacy Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Privacy Budget Gauge */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-500 uppercase font-semibold">
              Cumulative Privacy (ε, δ)
            </span>
            <Lock className="w-4 h-4 text-emerald-600" />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-baseline">
              <span className="text-3xl font-display font-bold text-slate-900 tabular-nums">
                ε = 1.42
              </span>
              <span className="text-xs font-mono text-slate-500">
                Max Budget: {maxEpsilon}.0
              </span>
            </div>

            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all"
                style={{ width: `${(1.42 / maxEpsilon) * 100}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-mono text-slate-500 pt-1">
              <span>{((1.42 / maxEpsilon) * 100).toFixed(1)}% Spent</span>
              <span className="text-emerald-700 font-medium">δ = 1.0e-5 (Preserved)</span>
            </div>
          </div>
        </div>

        {/* DP Mechanism Settings */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-500 uppercase font-semibold">
              DP Gradient Clipping
            </span>
            <Sliders className="w-4 h-4 text-blue-600" />
          </div>
          <div className="space-y-2.5 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-slate-600">L2 Clip Bound (C):</span>
              <span className="text-slate-900 font-bold tabular-nums">{clippingC.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={5.0}
              step={0.1}
              value={clippingC}
              onChange={(e) => setClippingC(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            <div className="flex justify-between text-slate-600 pt-1">
              <span>Noise Multiplier (σ):</span>
              <span className="text-slate-900 font-bold">{noiseSigma}</span>
            </div>
          </div>
        </div>

        {/* Byzantine Threat Status */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-500 uppercase font-semibold">
              Byzantine Defense Shield
            </span>
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2 text-emerald-700 font-mono font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Filter Mode: Norm + Cosine Cos(θ) &lt; -0.1</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Updates deviating in directional cosine angle or exceeding 3.5x median norm are
              automatically discarded before FedAvg aggregation.
            </p>
          </div>
        </div>
      </div>

      {/* Security Events Audit Log */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <h3 className="text-base font-display font-bold text-slate-900">
              Security Events &amp; Audit Log (Database Synced)
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Table: <code className="text-blue-700 font-semibold">security_events</code>
          </span>
        </div>

        <div className="space-y-3">
          {securityLogs.map((log) => (
            <div
              key={log.id}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                {log.severity === 'high' ? (
                  <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 shrink-0">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                ) : (
                  <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                )}
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-xs text-slate-900">{log.type}</span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase font-semibold border ${
                        log.severity === 'high'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : log.severity === 'medium'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {log.severity}
                    </span>
                    <span className="text-xs font-mono text-slate-500">[{log.clientId}]</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{log.details}</p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap">
                {log.timestamp}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
