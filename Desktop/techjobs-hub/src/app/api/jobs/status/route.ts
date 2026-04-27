import { NextResponse } from 'next/server'

export async function GET() {
  const scraperUrl = process.env.SCRAPER_API_URL

  if (scraperUrl && scraperUrl !== 'http://localhost:8000') {
    try {
      const res = await fetch(`${scraperUrl}/status`, {
        headers: { 'X-API-Key': process.env.SCRAPER_API_KEY || '' },
        next: { revalidate: 60 },
      })
      if (res.ok) {
        const data = await res.json()
        return NextResponse.json(data)
      }
    } catch {}
  }

  return NextResponse.json({
    is_running: false,
    last_run: null,
    total_jobs: 12,
    mode: 'mock',
    sources: [
      { name: 'LinkedIn', count: 5, last_scraped: null },
      { name: 'Indeed', count: 3, last_scraped: null },
      { name: 'Careers Pages', count: 4, last_scraped: null },
    ],
  })
}

export async function POST() {
  const scraperUrl = process.env.SCRAPER_API_URL

  if (scraperUrl && scraperUrl !== 'http://localhost:8000') {
    try {
      const res = await fetch(`${scraperUrl}/scrape`, {
        method: 'POST',
        headers: { 'X-API-Key': process.env.SCRAPER_API_KEY || '' },
      })
      if (res.ok) {
        return NextResponse.json({ started: true })
      }
    } catch {}
  }

  return NextResponse.json({ started: false, message: 'Scraper not configured' }, { status: 503 })
}
