export type Country = 'DE' | 'TR' | 'UK'
export type JobType = 'Staj' | 'Part-time' | 'Tam Zamanlı' | 'Uzaktan'
export type Level = 'Junior' | 'Mid' | 'Senior'

export interface Job {
  id: string
  title: string
  company: string
  company_logo?: string
  country: Country
  city: string
  type: JobType
  level: Level
  skills: string[]
  salary?: string
  description: string
  url: string
  posted_at: string
  source: string   // linkedin | indeed | careers_page
  match_score?: number
  is_new?: boolean
  is_featured?: boolean
  visa_sponsorship?: boolean
  remote?: boolean
}

export interface ScraperStatus {
  is_running: boolean
  last_run: string | null
  total_jobs: number
  sources: { name: string; count: number; last_scraped: string | null }[]
}

export interface Filters {
  search: string
  country: Country | 'all'
  type: JobType | 'all'
  level: Level | 'all'
  techs: string[]
  remote: boolean
  visa: boolean
  new_only: boolean
}
