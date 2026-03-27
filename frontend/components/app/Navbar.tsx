'use client'

interface Props {
  tab: string
  setTab: (t: any) => void
  profile: any
  onSettings: () => void
}

const tabs = [
  { id: 'profile',  label: 'Profile',  icon: ProfileIcon },
  { id: 'jobs',     label: 'Job Feed', icon: SearchIcon },
  { id: 'insights', label: 'Insights', icon: ChartIcon },
]

export default function Navbar({ tab, setTab, profile, onSettings }: Props) {
  return (
    <header className="sticky top-0 z-50 border-b border-border glass">
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between gap-6">

        {/* Logo */}
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <div className="w-7 h-7 rounded-lg bg-blue/15 border border-blue/30 flex items-center justify-center">
            <span className="font-mono text-[10px] font-bold text-blue">CM</span>
          </div>
          <span className="font-display font-bold text-sm text-text">CareerMind</span>
          <span className="hidden sm:block font-mono text-[10px] text-muted bg-card border border-border px-2 py-0.5 rounded-full">
            AI Career OS
          </span>
        </div>

        {/* Tabs */}
        <nav className="flex items-center gap-1 border-b border-transparent">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              disabled={id !== 'profile' && !profile}
              className={`relative flex items-center gap-2 px-4 h-14 font-body text-sm transition-colors
                ${tab === id ? 'text-text tab-active' : 'text-muted hover:text-text'}
                disabled:opacity-30 disabled:cursor-not-allowed`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {profile && (
            <div className="hidden sm:flex items-center gap-2 bg-cyan/5 border border-cyan/20 rounded-full px-3 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan animate-pulse" />
              <span className="font-mono text-[10px] text-cyan">{profile.name?.split(' ')[0]}</span>
            </div>
          )}
          <button
            onClick={onSettings}
            className="flex items-center gap-2 bg-card border border-border hover:border-blue/40 text-muted hover:text-text px-3 py-1.5 rounded-xl font-body text-sm transition-all"
          >
            <SettingsIcon size={14} />
            <span className="hidden sm:block">Settings</span>
          </button>
        </div>
      </div>
    </header>
  )
}

function ProfileIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M2 14c0-3.314 2.686-5 6-5s6 1.686 6 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}

function SearchIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}

function ChartIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <rect x="1" y="9" width="3" height="6" rx="1" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="6" y="5" width="3" height="10" rx="1" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="11" y="1" width="3" height="14" rx="1" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  )
}

function SettingsIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.41 1.41M11.54 11.54l1.41 1.41M3.05 12.95l1.41-1.41M11.54 4.46l1.41-1.41"
        stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  )
}
