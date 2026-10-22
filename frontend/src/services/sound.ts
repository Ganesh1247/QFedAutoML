// Web Audio API synthesized tactile mechanical clicks
let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext
    if (AudioContextClass) {
      audioCtx = new AudioContextClass()
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume()
  }
  return audioCtx
}

export function playTactileClick(type: 'switch' | 'button' | 'heavy' | 'beep' = 'button') {
  try {
    const ctx = getAudioContext()
    if (!ctx) return

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const now = ctx.currentTime

    osc.connect(gain)
    gain.connect(ctx.destination)

    if (type === 'switch') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(1400, now)
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.02)
      gain.gain.setValueAtTime(0.12, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025)
      osc.start(now)
      osc.stop(now + 0.025)
    } else if (type === 'button') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(900, now)
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.03)
      gain.gain.setValueAtTime(0.15, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035)
      osc.start(now)
      osc.stop(now + 0.035)
    } else if (type === 'heavy') {
      osc.type = 'square'
      osc.frequency.setValueAtTime(240, now)
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.06)
      gain.gain.setValueAtTime(0.18, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065)
      osc.start(now)
      osc.stop(now + 0.065)
    } else if (type === 'beep') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(1800, now)
      gain.gain.setValueAtTime(0.08, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
      osc.start(now)
      osc.stop(now + 0.08)
    }
  } catch {
    // AudioContext blocked or not supported
  }
}
