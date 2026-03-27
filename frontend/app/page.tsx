'use client'
import { useState } from 'react'
import Navbar from '@/components/app/Navbar'
import SettingsModal from '@/components/app/SettingsModal'
import ProfileTab from '@/components/app/ProfileTab'
import JobFeedTab from '@/components/app/JobFeedTab'
import InsightsTab from '@/components/app/InsightsTab'

export type Profile = Record<string, any>
export type ScoredJob = Record<string, any>

export default function Home() {
  const [tab, setTab] = useState<'profile' | 'jobs' | 'insights'>('profile')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [scoredJobs, setScoredJobs] = useState<ScoredJob[]>([])

  // Settings
  const [ollamaModel, setOllamaModel] = useState('qwen2.5:3b')
  const [rapidapiKey, setRapidapiKey] = useState('')
  const [locations, setLocations] = useState(['Mumbai', 'Bangalore', 'Remote'])
  const [salaryMin, setSalaryMin] = useState(14)
  const [salaryMax, setSalaryMax] = useState(24)
  const [maxJobs, setMaxJobs] = useState(10)

  const settings = { ollamaModel, rapidapiKey, locations, salaryMin, salaryMax, maxJobs }

  return (
    <div className="min-h-screen bg-ink flex flex-col">
      <Navbar tab={tab} setTab={setTab} profile={profile} onSettings={() => setSettingsOpen(true)} />

      <main className="flex-1 overflow-y-auto">
        {tab === 'profile'  && <ProfileTab profile={profile} setProfile={setProfile} settings={settings} />}
        {tab === 'jobs'     && <JobFeedTab profile={profile} scoredJobs={scoredJobs} setScoredJobs={setScoredJobs} settings={settings} setTab={setTab} />}
        {tab === 'insights' && <InsightsTab scoredJobs={scoredJobs} />}
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        ollamaModel={ollamaModel} setOllamaModel={setOllamaModel}
        rapidapiKey={rapidapiKey} setRapidapiKey={setRapidapiKey}
        locations={locations} setLocations={setLocations}
        salaryMin={salaryMin} setSalaryMin={setSalaryMin}
        salaryMax={salaryMax} setSalaryMax={setSalaryMax}
        maxJobs={maxJobs} setMaxJobs={setMaxJobs}
      />
    </div>
  )
}
