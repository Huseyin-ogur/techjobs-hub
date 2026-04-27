import { NextRequest, NextResponse } from 'next/server'
import { MOCK_JOBS } from '../../lib/mock-data'

export const revalidate = 300 // cache 5 minutes

export async function GET(req: NextRequest) {
  const scraperUrl = process.env.SCRAPER_API_URL

  // If scraper URL is configured, try to fetch real data
  if (scraperUrl && scraperUrl !== 'http://localhost:8000') {
    try {
      const params = req.nextUrl.searchParams.toString()
      const res = await fetch(`${scraperUrl}/jobs?${params}`, {
        next: { revalidate: 300 },
        headers: { 'X-API-Key': process.env.SCRAPER_API_KEY || '' },
      })

      if (res.ok) {
        const data = await res.json()
        return NextResponse.json(data)
      }
    } catch (err) {
      console.error('Scraper unavailable, using mock data:', err)
    }
  }

  // Fallback: return mock data with optional filtering
  const { searchParams } = req.nextUrl
  let jobs = [...MOCK_JOBS]

  const country = searchParams.get('country')
  if (country && country !== 'all') {
    jobs = jobs.filter(j => j.country === country)
  }

  const type = searchParams.get('type')
  if (type && type !== 'all') {
    jobs = jobs.filter(j => j.type === type)
  }

  const level = searchParams.get('level')
  if (level && level !== 'all') {
    jobs = jobs.filter(j => j.level === level)
  }

  const search = searchParams.get('q')
  if (search) {
    const q = search.toLowerCase()
    jobs = jobs.filter(j =>
      j.title.toLowerCase().includes(q) ||
      j.company.toLowerCase().includes(q) ||
      j.skills.some(s => s.toLowerCase().includes(q))
    )
  }

  const techs = searchParams.get('techs')
  if (techs) {
    const techList = techs.split(',')
    jobs = jobs.filter(j => techList.some(t => j.skills.includes(t)))
  }

  const remote = searchParams.get('remote')
  if (remote === 'true') {
    jobs = jobs.filter(j => j.remote || j.type === 'Uzaktan')
  }

  const newOnly = searchParams.get('new_only')
  if (newOnly === 'true') {
    jobs = jobs.filter(j => j.is_new)
  }

  // Sort by match score by default
  jobs.sort((a, b) => (b.match_score || 0) - (a.match_score || 0))

  return NextResponse.json({ jobs, total: jobs.length, source: 'mock' })
}
