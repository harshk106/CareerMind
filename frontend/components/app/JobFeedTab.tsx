'use client'
import { useState } from 'react'

const API = 'http://localhost:8000'

interface Props {
  profile: any
  scoredJobs: any[]
  setScoredJobs: (j: any[]) => void
  settings: any
  setTab: (t: any) => void
}

export default function JobFeedTab({ profile, scoredJobs, setScoredJobs, settings, setTab }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [minScore, setMinScore] = useState(40)
  const [priorities, setPriorities] = useState(['high', 'medium'])
  const [sortBy, setSortBy] = useState<'score' | 'newest'>('score')
  const [expanded, setExpanded] = useState<string | null>(null)

  const findJobs = async () => {
    setLoading(true); setError('')
    try {
      const res = await fetch(`${API}/api/find-jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          rapidapi_key: settings.rapidapiKey,
          model: settings.ollamaModel,
          salary_min: settings.salaryMin * 100000,
          salary_max: settings.salaryMax * 100000,
          locations: settings.locations,
          max_jobs: settings.maxJobs,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail)
      setScoredJobs(data.jobs)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  const togglePriority = (p: string) =>
    setPriorities(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p])

  const downloadCSV = () => {
    const headers = ['Title','Company','Location','Remote','Score','Priority','Skills','Experience','Salary','Location Fit','Opportunity','Domain','Verdict','Strengths','Gaps','Tip','Days Old','Source','Apply URL']
    const rows = filtered.map(sj => [
      sj.job.title, sj.job.company, sj.job.location, sj.job.is_remote,
      sj.score, sj.apply_priority,
      sj.breakdown.skills_match, sj.breakdown.experience_alignment, sj.breakdown.salary_fit,
      sj.breakdown.location_fit, sj.breakdown.opportunity_quality, sj.breakdown.domain_bonus,
      sj.one_line_verdict, sj.strengths.join(' | '), sj.gaps.join(' | '),
      sj.positioning_tip, sj.job.days_old, sj.job.source, sj.job.apply_url,
    ])
    const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'careermind_jobs.csv' })
    a.click()
  }

  let filtered = scoredJobs.filter(j => j.score >= minScore && priorities.includes(j.apply_priority))
  if (sortBy === 'newest') filtered = [...filtered].sort((a, b) => a.job.days_old - b.job.days_old)

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center px-6">
        <div className="w-16 h-16 rounded-2xl bg-card border border-border flex items-center justify-center mb-5">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <circle cx="11" cy="11" r="7" stroke="#4493F8" strokeWidth="1.5"/>
            <path d="M16.5 16.5L21 21" stroke="#4493F8" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </div>
        <h2 className="font-display font-bold text-xl text-text mb-2">Parse your resume first</h2>
        <p className="font-body text-muted text-sm mb-6">Go to the Profile tab and upload your resume to get started</p>
        <button onClick={() => setTab('profile')}
          className="bg-blue text-white font-display font-bold px-6 py-2.5 rounded-xl hover:bg-blue/90 transition-all">
          Go to Profile →
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">

      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
        <div>
          <h1 className="font-display font-extrabold text-2xl text-text mb-1">Job Feed</h1>
          <p className="font-mono text-xs text-muted">
            {profile.target_titles?.slice(0, 3).join(' · ')} · {settings.locations.join(', ')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!settings.rapidapiKey && (
            <span className="font-mono text-[10px] text-amber bg-amber/5 border border-amber/20 px-3 py-1.5 rounded-lg">
              ⚠ Add RapidAPI key in Settings
            </span>
          )}
          <button
            onClick={findJobs}
            disabled={loading || !settings.rapidapiKey}
            className="bg-blue text-white font-display font-bold px-5 py-2.5 rounded-xl hover:bg-blue/90 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                Scoring...
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                Find My Jobs
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/8 border border-red-500/20 rounded-xl px-4 py-3 mb-4">
          <p className="font-mono text-xs text-red-400">Error: {error}</p>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="bg-surface border border-border rounded-2xl p-12 text-center mb-6">
          <div className="flex items-center justify-center gap-3 mb-3">
            <svg className="w-5 h-5 animate-spin text-blue" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
            <span className="font-display font-bold text-text">Finding and scoring jobs...</span>
          </div>
          <p className="font-mono text-xs text-muted">Fetching from JSearch → Scoring with {settings.ollamaModel}</p>
          <p className="font-mono text-xs text-muted mt-1">~{settings.maxJobs * 8}s with a local model</p>
        </div>
      )}

      {scoredJobs.length > 0 && !loading && (
        <>
          {/* Filters bar */}
          <div className="bg-surface border border-border rounded-xl px-4 py-3 mb-4 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-muted uppercase tracking-widest">Min</span>
              <input type="range" min={0} max={100} value={minScore}
                onChange={e => setMinScore(Number(e.target.value))}
                className="w-20 accent-blue" />
              <span className="font-mono text-xs text-blue w-6">{minScore}</span>
            </div>

            <div className="flex items-center gap-1.5">
              {['high', 'medium', 'low'].map(p => (
                <button key={p} onClick={() => togglePriority(p)}
                  className={`font-mono text-[10px] px-2.5 py-1 rounded-lg border transition-all capitalize
                    ${priorities.includes(p)
                      ? p === 'high'   ? 'bg-cyan/10 border-cyan/30 text-cyan'
                      : p === 'medium' ? 'bg-amber/10 border-amber/30 text-amber'
                      :                  'bg-red-500/10 border-red-500/30 text-red-400'
                      : 'bg-card border-border text-muted'}`}>
                  {p}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <select value={sortBy} onChange={e => setSortBy(e.target.value as any)}
                className="bg-card border border-border rounded-lg px-3 py-1.5 font-mono text-xs text-text focus:outline-none focus:border-blue">
                <option value="score">Score ↓</option>
                <option value="newest">Newest First</option>
              </select>
              <button onClick={downloadCSV}
                className="font-mono text-xs text-muted hover:text-text border border-border hover:border-muted px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                  <path d="M8 2v8M5 7l3 3 3-3M2 12v1a1 1 0 001 1h10a1 1 0 001-1v-1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                CSV
              </button>
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-4 gap-3 mb-5">
            {[
              { label: 'Showing',    value: filtered.length,    color: 'text-text' },
              { label: 'High',       value: filtered.filter(j => j.apply_priority === 'high').length,   color: 'text-cyan' },
              { label: 'Medium',     value: filtered.filter(j => j.apply_priority === 'medium').length, color: 'text-amber' },
              { label: 'Avg Score',  value: filtered.length ? `${Math.floor(filtered.reduce((s,j) => s+j.score,0)/filtered.length)}` : '—', color: 'text-blue' },
            ].map(s => (
              <div key={s.label} className="bg-surface border border-border rounded-xl p-3 text-center">
                <div className={`font-display font-extrabold text-xl ${s.color}`}>{s.value}</div>
                <div className="font-mono text-[10px] text-muted uppercase tracking-widest mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Job cards */}
          <div className="space-y-3">
            {filtered.map(sj => {
              const j = sj.job
              const isOpen = expanded === j.id
              const scoreColor = sj.score >= 75 ? '#39D353' : sj.score >= 55 ? '#E3B341' : '#ef4444'
              const priorityStyle = sj.apply_priority === 'high'
                ? 'bg-cyan/8 border-cyan/25 text-cyan'
                : sj.apply_priority === 'medium'
                ? 'bg-amber/8 border-amber/25 text-amber'
                : 'bg-red-500/8 border-red-500/25 text-red-400'

              // SVG score ring
              const r = 18, circ = 2 * Math.PI * r
              const dash = (sj.score / 100) * circ

              return (
                <div key={j.id}
                  className="bg-surface border border-border rounded-2xl overflow-hidden hover:border-blue/20 transition-all"
                  style={{ borderLeft: `3px solid ${scoreColor}` }}>

                  {/* Card header */}
                  <div className="p-5 cursor-pointer" onClick={() => setExpanded(isOpen ? null : j.id)}>
                    <div className="flex items-start gap-4">

                      {/* Score ring */}
                      <div className="flex-shrink-0 relative w-12 h-12">
                        <svg width="48" height="48" viewBox="0 0 48 48">
                          <circle cx="24" cy="24" r={r} fill="none" stroke="#21262D" strokeWidth="3"/>
                          <circle cx="24" cy="24" r={r} fill="none" stroke={scoreColor}
                            strokeWidth="3" strokeLinecap="round"
                            strokeDasharray={`${dash} ${circ}`}
                            className="score-ring"
                            style={{ filter: `drop-shadow(0 0 4px ${scoreColor}80)` }}/>
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] font-bold" style={{ color: scoreColor }}>
                          {sj.score}
                        </span>
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className={`font-mono text-[10px] px-2 py-0.5 rounded-full border uppercase tracking-widest ${priorityStyle}`}>
                            {sj.apply_priority}
                          </span>
                          {j.is_remote && (
                            <span className="font-mono text-[10px] px-2 py-0.5 rounded-full border bg-blue/5 border-blue/20 text-blue">Remote</span>
                          )}
                          <span className="font-mono text-[10px] text-muted">{j.days_old}d ago · {j.source}</span>
                        </div>
                        <h3 className="font-display font-bold text-base text-text">{j.title}</h3>
                        <p className="font-body text-sm text-muted">{j.company} · {j.location}</p>
                        {(j.salary_min || j.salary_max) && (
                          <p className="font-mono text-xs text-cyan mt-0.5">
                            {j.salary_currency} {[j.salary_min, j.salary_max].filter(Boolean).map((v: number) => v.toLocaleString()).join(' – ')}
                          </p>
                        )}
                        <p className="font-body text-xs text-muted italic mt-1.5">"{sj.one_line_verdict}"</p>
                      </div>

                      {/* Chevron */}
                      <div className="flex-shrink-0 text-muted mt-1">
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none"
                          className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                          <path d="M3 6l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Expanded */}
                  {isOpen && (
                    <div className="border-t border-border grid md:grid-cols-3">

                      {/* Left: strengths, gaps, tip */}
                      <div className="md:col-span-2 p-5 space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="font-mono text-[10px] text-cyan uppercase tracking-widest mb-2">Why you fit</p>
                            <ul className="space-y-1.5">
                              {sj.strengths.map((s: string, i: number) => (
                                <li key={i} className="font-body text-xs text-muted flex gap-1.5">
                                  <span className="text-cyan flex-shrink-0">✓</span>{s}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="font-mono text-[10px] text-amber uppercase tracking-widest mb-2">Gaps</p>
                            <ul className="space-y-1.5">
                              {sj.gaps.length
                                ? sj.gaps.map((g: string, i: number) => (
                                    <li key={i} className="font-body text-xs text-muted flex gap-1.5">
                                      <span className="text-amber flex-shrink-0">→</span>{g}
                                    </li>
                                  ))
                                : <li className="font-body text-xs text-cyan">No significant gaps</li>
                              }
                            </ul>
                          </div>
                        </div>

                        <div className="bg-blue/5 border border-blue/15 rounded-xl p-3.5">
                          <p className="font-mono text-[10px] text-blue uppercase tracking-widest mb-1">How to position yourself</p>
                          <p className="font-body text-xs text-muted">{sj.positioning_tip}</p>
                        </div>

                        {j.apply_url && (
                          <a href={j.apply_url} target="_blank"
                            className="inline-flex items-center gap-2 bg-blue text-white font-display font-bold text-sm px-5 py-2.5 rounded-xl hover:bg-blue/90 transition-all">
                            Apply Now
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </a>
                        )}
                      </div>

                      {/* Right: score breakdown */}
                      <div className="border-t md:border-t-0 md:border-l border-border p-5">
                        <p className="font-mono text-[10px] text-muted uppercase tracking-widest mb-4">Score Breakdown</p>
                        <div className="space-y-3">
                          {[
                            { label: 'Skills',      val: sj.breakdown.skills_match,         max: 30, color: '#4493F8' },
                            { label: 'Experience',  val: sj.breakdown.experience_alignment,  max: 20, color: '#39D353' },
                            { label: 'Salary',      val: sj.breakdown.salary_fit,            max: 20, color: '#39D353' },
                            { label: 'Location',    val: sj.breakdown.location_fit,          max: 15, color: '#4493F8' },
                            { label: 'Opportunity', val: sj.breakdown.opportunity_quality,   max: 10, color: '#E3B341' },
                            { label: 'Domain',      val: sj.breakdown.domain_bonus,          max: 5,  color: '#E3B341' },
                          ].map(item => (
                            <div key={item.label}>
                              <div className="flex justify-between mb-1">
                                <span className="font-body text-xs text-muted">{item.label}</span>
                                <span className="font-mono text-xs" style={{ color: item.color }}>{item.val}/{item.max}</span>
                              </div>
                              <div className="h-1.5 bg-border rounded-full overflow-hidden">
                                <div className="h-full rounded-full transition-all duration-700"
                                  style={{ width: `${(item.val / item.max) * 100}%`, background: item.color, boxShadow: `0 0 6px ${item.color}50` }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}

      {!loading && scoredJobs.length === 0 && (
        <div className="bg-surface border border-border rounded-2xl p-16 text-center">
          <div className="w-14 h-14 rounded-2xl bg-card border border-border flex items-center justify-center mx-auto mb-4">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <circle cx="11" cy="11" r="7" stroke="#4493F8" strokeWidth="1.5"/>
              <path d="M16.5 16.5L21 21" stroke="#4493F8" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
          <p className="font-display font-bold text-text mb-2">No jobs yet</p>
          <p className="font-body text-sm text-muted">Click "Find My Jobs" to discover and score roles matched to your profile</p>
        </div>
      )}
    </div>
  )
}
