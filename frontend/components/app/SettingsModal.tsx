'use client'
import { useEffect, useRef } from 'react'

const LOCATIONS = ['Mumbai', 'Bangalore', 'Remote', 'Hyderabad', 'Pune', 'Delhi NCR', 'Global Remote']

interface Props {
  open: boolean
  onClose: () => void
  ollamaModel: string; setOllamaModel: (v: string) => void
  rapidapiKey: string; setRapidapiKey: (v: string) => void
  locations: string[]; setLocations: (v: string[]) => void
  salaryMin: number;   setSalaryMin: (v: number) => void
  salaryMax: number;   setSalaryMax: (v: number) => void
  maxJobs: number;     setMaxJobs: (v: number) => void
}

export default function SettingsModal({ open, onClose, ...p }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])

  if (!open) return null

  const toggleLoc = (loc: string) =>
    p.setLocations(p.locations.includes(loc) ? p.locations.filter(l => l !== loc) : [...p.locations, loc])

  return (
    <div className="fixed inset-0 z-50 modal-backdrop flex items-center justify-center p-4" onClick={onClose}>
      <div
        ref={ref}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-lg bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden fade-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="font-display font-bold text-base text-text">Settings</h2>
            <p className="font-mono text-[10px] text-muted mt-0.5">Configure your API keys and preferences</p>
          </div>
          <button onClick={onClose} className="text-muted hover:text-text transition-colors p-1">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        <div className="px-6 py-5 space-y-6 max-h-[75vh] overflow-y-auto">

          {/* API Keys section */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-5 h-5 rounded bg-blue/10 border border-blue/20 flex items-center justify-center">
                <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
                  <path d="M11 1a4 4 0 014 4 4 4 0 01-4 4 4 4 0 01-3.86-3H1v2H0V6H1V4h6.14A4 4 0 0111 1zm0 1a3 3 0 100 6 3 3 0 000-6z" fill="currentColor" className="text-blue"/>
                </svg>
              </div>
              <span className="font-display font-bold text-sm text-text">API Keys</span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="font-mono text-[10px] text-muted uppercase tracking-widest block mb-1.5">
                  RapidAPI Key <span className="text-blue">(JSearch)</span>
                </label>
                <input
                  type="password"
                  value={p.rapidapiKey}
                  onChange={e => p.setRapidapiKey(e.target.value)}
                  className="input-field"
                  placeholder="Enter your RapidAPI key"
                />
                <p className="font-mono text-[10px] text-muted mt-1">
                  Get it at <a href="https://rapidapi.com" target="_blank" className="text-blue hover:underline">rapidapi.com</a> → subscribe to JSearch (free tier)
                </p>
              </div>

              <div>
                <label className="font-mono text-[10px] text-muted uppercase tracking-widest block mb-1.5">
                  Ollama Model
                </label>
                <input
                  value={p.ollamaModel}
                  onChange={e => p.setOllamaModel(e.target.value)}
                  className="input-field"
                  placeholder="qwen2.5:3b"
                />
                <p className="font-mono text-[10px] text-muted mt-1">
                  Must be pulled locally via <code className="text-blue">ollama pull &lt;model&gt;</code>
                </p>
              </div>
            </div>
          </div>

          <div className="h-px bg-border" />

          {/* Preferences */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-5 h-5 rounded bg-cyan/10 border border-cyan/20 flex items-center justify-center">
                <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
                  <path d="M8 1l1.5 4.5H14l-3.75 2.75 1.5 4.5L8 10l-3.75 2.75 1.5-4.5L2 5.5h4.5z" stroke="currentColor" strokeWidth="1.2" className="text-cyan"/>
                </svg>
              </div>
              <span className="font-display font-bold text-sm text-text">Job Preferences</span>
            </div>

            <div className="space-y-4">
              {/* Locations */}
              <div>
                <label className="font-mono text-[10px] text-muted uppercase tracking-widest block mb-2">
                  Preferred Locations
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {LOCATIONS.map(loc => (
                    <button
                      key={loc}
                      onClick={() => toggleLoc(loc)}
                      className={`font-mono text-[10px] px-2.5 py-1 rounded-lg border transition-all
                        ${p.locations.includes(loc)
                          ? 'bg-blue/10 border-blue/30 text-blue'
                          : 'bg-card border-border text-muted hover:border-muted'
                        }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>

              {/* Salary */}
              <div>
                <label className="font-mono text-[10px] text-muted uppercase tracking-widest block mb-2">
                  CTC Range (Lakhs/year)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    value={p.salaryMin}
                    onChange={e => p.setSalaryMin(Number(e.target.value))}
                    className="input-field"
                    placeholder="Min"
                  />
                  <span className="text-muted font-mono text-xs flex-shrink-0">to</span>
                  <input
                    type="number"
                    value={p.salaryMax}
                    onChange={e => p.setSalaryMax(Number(e.target.value))}
                    className="input-field"
                    placeholder="Max"
                  />
                </div>
              </div>

              {/* Max jobs */}
              <div>
                <label className="font-mono text-[10px] text-muted uppercase tracking-widest block mb-2">
                  Max Jobs to Score: <span className="text-blue">{p.maxJobs}</span>
                </label>
                <input
                  type="range" min={5} max={20} value={p.maxJobs}
                  onChange={e => p.setMaxJobs(Number(e.target.value))}
                  className="w-full accent-blue"
                />
                <div className="flex justify-between font-mono text-[10px] text-muted mt-1">
                  <span>5 (faster)</span><span>20 (thorough)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border flex items-center justify-between">
          <p className="font-mono text-[10px] text-muted">
            Keys stored in browser memory only
          </p>
          <button
            onClick={onClose}
            className="bg-blue text-white font-display font-bold text-sm px-5 py-2 rounded-xl hover:bg-blue/90 transition-all"
          >
            Save & Close
          </button>
        </div>
      </div>
    </div>
  )
}
