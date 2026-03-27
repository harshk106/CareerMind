'use client'
import { useState, useRef, useEffect } from 'react'

const API = 'http://localhost:8000'
const CACHE_KEY = 'careermind_profile'

interface Props {
  profile: any
  setProfile: (p: any) => void
  settings: { ollamaModel: string }
}

export default function ProfileTab({ profile, setProfile, settings }: Props) {
  const [resumeText, setResumeText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fromCache, setFromCache] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const cached = localStorage.getItem(CACHE_KEY)
    if (cached && !profile) { setProfile(JSON.parse(cached)); setFromCache(true) }
  }, [])

  const handleFile = async (file: File) => {
    const form = new FormData()
    form.append('file', file)
    form.append('model', settings.ollamaModel)
    setLoading(true); setError('')
    try {
      const res = await fetch(`${API}/api/parse-resume-file`, { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail)
      localStorage.setItem(CACHE_KEY, JSON.stringify(data.profile))
      setProfile(data.profile); setFromCache(false)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  const handleParse = async () => {
    if (!resumeText.trim()) return
    setLoading(true); setError('')
    try {
      const res = await fetch(`${API}/api/parse-resume`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume_text: resumeText, model: settings.ollamaModel }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail)
      localStorage.setItem(CACHE_KEY, JSON.stringify(data.profile))
      setProfile(data.profile); setFromCache(false)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  const clearCache = () => {
    localStorage.removeItem(CACHE_KEY)
    setProfile(null); setFromCache(false); setResumeText('')
  }

  const skillColors: Record<string, string> = {
    expert:     'bg-blue/10 border-blue/25 text-blue',
    proficient: 'bg-cyan/10 border-cyan/25 text-cyan',
    familiar:   'bg-card border-border text-muted',
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">

      {!profile ? (
        /* ── Upload state ── */
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-10">
            <h1 className="font-display font-extrabold text-3xl text-text mb-2">
              Parse your <span className="gradient-text">resume</span>
            </h1>
            <p className="font-body text-muted">AI extracts your skills, seniority, and target roles in seconds</p>
          </div>

          {fromCache && (
            <div className="flex items-center justify-between bg-amber/5 border border-amber/20 rounded-xl px-4 py-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-amber animate-pulse" />
                <span className="font-mono text-xs text-amber">Profile loaded from cache</span>
              </div>
              <button onClick={clearCache} className="font-mono text-[10px] text-muted hover:text-red-400 transition-colors">Clear</button>
            </div>
          )}

          {/* Drop zone */}
          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}
            className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all mb-4
              ${dragging ? 'border-blue bg-blue/5' : 'border-border hover:border-blue/40 hover:bg-blue/3'}`}
          >
            <div className="w-12 h-12 rounded-2xl bg-card border border-border flex items-center justify-center mx-auto mb-4">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M10 2v10M6 6l4-4 4 4" stroke="#4493F8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M3 14v2a1 1 0 001 1h12a1 1 0 001-1v-2" stroke="#8B949E" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </div>
            <p className="font-body text-sm text-muted mb-1">
              Drop your resume or <span className="text-blue">click to upload</span>
            </p>
            <p className="font-mono text-xs text-muted">.pdf or .txt supported</p>
            <input ref={fileRef} type="file" accept=".pdf,.txt" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
          </div>

          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-px bg-border" />
            <span className="font-mono text-xs text-muted">or paste text</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <textarea
            value={resumeText}
            onChange={e => setResumeText(e.target.value)}
            placeholder="Paste your full resume here..."
            rows={8}
            className="w-full bg-card border border-border rounded-2xl px-4 py-3 font-mono text-xs text-text placeholder:text-muted focus:outline-none focus:border-blue transition-colors resize-none mb-4"
          />

          {error && (
            <div className="bg-red-500/8 border border-red-500/20 rounded-xl px-4 py-3 mb-4">
              <p className="font-mono text-xs text-red-400">Error: {error}</p>
            </div>
          )}

          <button
            onClick={handleParse}
            disabled={loading || !resumeText.trim()}
            className="w-full bg-blue text-white font-display font-bold py-3.5 rounded-2xl hover:bg-blue/90 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                {settings.ollamaModel} is reading your resume...
              </>
            ) : 'Parse Resume →'}
          </button>
        </div>

      ) : (
        /* ── Profile display ── */
        <div className="fade-up">

          {/* Hero header */}
          <div className="bg-surface border border-border rounded-2xl p-6 mb-6 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue/5 via-transparent to-cyan/5 pointer-events-none" />
            <div className="relative flex items-start justify-between gap-4 flex-wrap">
              <div>
                <h1 className="font-display font-extrabold text-2xl text-text mb-1">{profile.name}</h1>
                <p className="font-mono text-xs text-muted">📍 {profile.location} · ✉️ {profile.email}</p>
                <p className="font-body text-sm text-muted mt-3 max-w-xl">{profile.positioning_statement}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-center bg-card border border-border rounded-xl px-4 py-3">
                  <div className="font-display font-extrabold text-xl text-blue">{profile.years_of_experience}</div>
                  <div className="font-mono text-[10px] text-muted uppercase tracking-widest">Years</div>
                </div>
                <div className="text-center bg-card border border-border rounded-xl px-4 py-3">
                  <div className="font-display font-extrabold text-xl text-cyan capitalize">{profile.seniority}</div>
                  <div className="font-mono text-[10px] text-muted uppercase tracking-widest">Level</div>
                </div>
                <button onClick={clearCache} className="text-muted hover:text-red-400 transition-colors p-2 rounded-xl hover:bg-red-500/5 border border-transparent hover:border-red-500/20">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                    <path d="M2 4h12M5 4V2h6v2M6 7v5M10 7v5M3 4l1 10h8l1-10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">

            {/* Skills */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-surface border border-border rounded-2xl p-5">
                <p className="font-mono text-[10px] text-muted uppercase tracking-widest mb-4">Skills</p>
                {(['expert', 'proficient', 'familiar'] as const).map(level => {
                  const skills = profile.core_skills?.filter((s: any) => s.level === level)
                  if (!skills?.length) return null
                  return (
                    <div key={level} className="mb-3 last:mb-0">
                      <span className="font-mono text-[9px] text-muted uppercase tracking-widest block mb-1.5">{level}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {skills.map((s: any) => (
                          <span key={s.name} className={`font-mono text-[10px] border px-2.5 py-1 rounded-lg ${skillColors[level]}`}>
                            {s.in_production && <span className="mr-1 opacity-60">●</span>}{s.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Target roles */}
              <div className="bg-surface border border-border rounded-2xl p-5">
                <p className="font-mono text-[10px] text-muted uppercase tracking-widest mb-3">Target Roles</p>
                <div className="flex flex-wrap gap-2">
                  {profile.target_titles?.map((t: string) => (
                    <span key={t} className="font-body text-sm bg-blue/8 border border-blue/20 text-blue px-3 py-1.5 rounded-xl">{t}</span>
                  ))}
                </div>
              </div>

              {/* Domain */}
              {profile.domain_expertise?.length > 0 && (
                <div className="bg-surface border border-border rounded-2xl p-5">
                  <p className="font-mono text-[10px] text-muted uppercase tracking-widest mb-3">Domain Expertise</p>
                  <div className="flex flex-wrap gap-2">
                    {profile.domain_expertise.map((d: string) => (
                      <span key={d} className="font-body text-sm bg-amber/8 border border-amber/20 text-amber px-3 py-1.5 rounded-xl">{d}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Strengths + Gaps */}
            <div className="space-y-4">
              <div className="bg-surface border border-border rounded-2xl p-5">
                <p className="font-mono text-[10px] text-cyan uppercase tracking-widest mb-3">Strengths</p>
                <ul className="space-y-2">
                  {profile.strengths?.map((s: string, i: number) => (
                    <li key={i} className="flex gap-2 font-body text-sm text-muted">
                      <span className="text-cyan flex-shrink-0 mt-0.5">✓</span>{s}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-5">
                <p className="font-mono text-[10px] text-amber uppercase tracking-widest mb-3">Gaps to Address</p>
                <ul className="space-y-2">
                  {profile.gaps?.map((g: string, i: number) => (
                    <li key={i} className="flex gap-2 font-body text-sm text-muted">
                      <span className="text-amber flex-shrink-0 mt-0.5">→</span>{g}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
