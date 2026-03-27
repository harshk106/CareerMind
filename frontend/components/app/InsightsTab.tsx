'use client'

interface Props { scoredJobs: any[] }

export default function InsightsTab({ scoredJobs }: Props) {
  if (!scoredJobs.length) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center px-6">
        <div className="w-16 h-16 rounded-2xl bg-card border border-border flex items-center justify-center mb-5">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <rect x="2" y="14" width="4" height="8" rx="1" stroke="#4493F8" strokeWidth="1.5"/>
            <rect x="9" y="8"  width="4" height="14" rx="1" stroke="#4493F8" strokeWidth="1.5"/>
            <rect x="16" y="2" width="4" height="20" rx="1" stroke="#4493F8" strokeWidth="1.5"/>
          </svg>
        </div>
        <h2 className="font-display font-bold text-xl text-text mb-2">No data yet</h2>
        <p className="font-body text-sm text-muted">Run a job search first to see market insights</p>
      </div>
    )
  }

  const total   = scoredJobs.length
  const high    = scoredJobs.filter(j => j.apply_priority === 'high')
  const medium  = scoredJobs.filter(j => j.apply_priority === 'medium')
  const low     = scoredJobs.filter(j => j.apply_priority === 'low')
  const avgScore  = Math.floor(scoredJobs.reduce((s, j) => s + j.score, 0) / total)
  const bestScore = Math.max(...scoredJobs.map(j => j.score))

  const gapCounts: Record<string, number> = {}
  scoredJobs.forEach(j => j.gaps.forEach((g: string) => { gapCounts[g] = (gapCounts[g] || 0) + 1 }))
  const topGaps = Object.entries(gapCounts).sort((a, b) => b[1] - a[1]).slice(0, 6)

  const strCounts: Record<string, number> = {}
  scoredJobs.forEach(j => j.strengths.forEach((s: string) => { strCounts[s] = (strCounts[s] || 0) + 1 }))
  const topStrengths = Object.entries(strCounts).sort((a, b) => b[1] - a[1]).slice(0, 6)

  const avgBd = {
    skills_match:         Math.floor(scoredJobs.reduce((s, j) => s + j.breakdown.skills_match, 0) / total),
    experience_alignment: Math.floor(scoredJobs.reduce((s, j) => s + j.breakdown.experience_alignment, 0) / total),
    salary_fit:           Math.floor(scoredJobs.reduce((s, j) => s + j.breakdown.salary_fit, 0) / total),
    location_fit:         Math.floor(scoredJobs.reduce((s, j) => s + j.breakdown.location_fit, 0) / total),
    opportunity_quality:  Math.floor(scoredJobs.reduce((s, j) => s + j.breakdown.opportunity_quality, 0) / total),
    domain_bonus:         Math.floor(scoredJobs.reduce((s, j) => s + j.breakdown.domain_bonus, 0) / total),
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 fade-up">
      <div className="mb-8">
        <h1 className="font-display font-extrabold text-2xl text-text mb-1">Market Insights</h1>
        <p className="font-body text-muted text-sm">Analysis across {total} scored jobs</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
        {[
          { label: 'Jobs Scored',   value: total,            color: 'text-text' },
          { label: 'High Priority', value: high.length,      color: 'text-cyan' },
          { label: 'Medium',        value: medium.length,    color: 'text-amber' },
          { label: 'Avg Score',     value: `${avgScore}`,    color: 'text-blue' },
          { label: 'Best Match',    value: `${bestScore}`,   color: 'text-blue' },
        ].map(s => (
          <div key={s.label} className="bg-surface border border-border rounded-2xl p-4 text-center">
            <div className={`font-display font-extrabold text-2xl ${s.color}`}>{s.value}</div>
            <div className="font-mono text-[10px] text-muted uppercase tracking-widest mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-5 mb-5">

        {/* Score distribution */}
        <div className="bg-surface border border-border rounded-2xl p-6">
          <p className="font-mono text-[10px] text-muted uppercase tracking-widest mb-5">Score Distribution</p>
          <div className="space-y-4">
            {[
              { label: 'High  75+',    count: high.length,   color: '#39D353' },
              { label: 'Medium 55–74', count: medium.length, color: '#E3B341' },
              { label: 'Low  <55',     count: low.length,    color: '#ef4444' },
            ].map(item => (
              <div key={item.label}>
                <div className="flex justify-between mb-1.5">
                  <span className="font-body text-sm text-muted">{item.label}</span>
                  <span className="font-mono text-sm font-bold" style={{ color: item.color }}>{item.count}</span>
                </div>
                <div className="h-2 bg-border rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${(item.count / total) * 100}%`, background: item.color, boxShadow: `0 0 8px ${item.color}50` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Mini donut summary */}
          <div className="flex items-center justify-center gap-6 mt-6 pt-5 border-t border-border">
            {[
              { label: 'High',   pct: Math.round((high.length / total) * 100),   color: '#39D353' },
              { label: 'Medium', pct: Math.round((medium.length / total) * 100), color: '#E3B341' },
              { label: 'Low',    pct: Math.round((low.length / total) * 100),    color: '#ef4444' },
            ].map(item => (
              <div key={item.label} className="text-center">
                <div className="font-display font-extrabold text-lg" style={{ color: item.color }}>{item.pct}%</div>
                <div className="font-mono text-[10px] text-muted">{item.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Avg breakdown */}
        <div className="bg-surface border border-border rounded-2xl p-6">
          <p className="font-mono text-[10px] text-muted uppercase tracking-widest mb-5">Avg Score Breakdown</p>
          <div className="space-y-3.5">
            {[
              { label: 'Skills Match',  val: avgBd.skills_match,         max: 30, color: '#4493F8' },
              { label: 'Experience',    val: avgBd.experience_alignment,  max: 20, color: '#39D353' },
              { label: 'Salary Fit',    val: avgBd.salary_fit,            max: 20, color: '#39D353' },
              { label: 'Location',      val: avgBd.location_fit,          max: 15, color: '#4493F8' },
              { label: 'Opportunity',   val: avgBd.opportunity_quality,   max: 10, color: '#E3B341' },
              { label: 'Domain Bonus',  val: avgBd.domain_bonus,          max: 5,  color: '#E3B341' },
            ].map(item => (
              <div key={item.label}>
                <div className="flex justify-between mb-1">
                  <span className="font-body text-xs text-muted">{item.label}</span>
                  <span className="font-mono text-xs" style={{ color: item.color }}>{item.val}/{item.max}</span>
                </div>
                <div className="h-1.5 bg-border rounded-full overflow-hidden">
                  <div className="h-full rounded-full"
                    style={{ width: `${(item.val / item.max) * 100}%`, background: item.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">

        {/* Top gaps */}
        <div className="bg-surface border border-border rounded-2xl p-6">
          <p className="font-mono text-[10px] text-amber uppercase tracking-widest mb-5">Most Common Gaps</p>
          {topGaps.length ? (
            <div className="space-y-3">
              {topGaps.map(([gap, count]) => (
                <div key={gap} className="flex items-center gap-3">
                  <span className="font-body text-sm text-muted flex-1 truncate">{gap}</span>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="w-20 h-1.5 bg-border rounded-full overflow-hidden">
                      <div className="h-full bg-amber rounded-full" style={{ width: `${(count / total) * 100}%` }} />
                    </div>
                    <span className="font-mono text-xs text-amber w-6 text-right">{count}x</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="font-body text-sm text-cyan">No common gaps found — great fit across the board!</p>
          )}
        </div>

        {/* Top strengths */}
        <div className="bg-surface border border-border rounded-2xl p-6">
          <p className="font-mono text-[10px] text-cyan uppercase tracking-widest mb-5">Most Common Strengths</p>
          <div className="space-y-3">
            {topStrengths.map(([strength, count]) => (
              <div key={strength} className="flex items-center gap-3">
                <span className="font-body text-sm text-muted flex-1 truncate">{strength}</span>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className="w-20 h-1.5 bg-border rounded-full overflow-hidden">
                    <div className="h-full bg-cyan rounded-full" style={{ width: `${(count / total) * 100}%` }} />
                  </div>
                  <span className="font-mono text-xs text-cyan w-6 text-right">{count}x</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
