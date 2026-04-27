'use client'
import { useState, useEffect, useCallback } from 'react'
import { Job, Filters } from './lib/types'
import JobCard from './components/JobCard'
import FilterSidebar from './components/FilterSidebar'

const DEFAULT_FILTERS: Filters = {
  search: '', country: 'all', type: 'all', level: 'all',
  techs: [], remote: false, visa: false, new_only: false,
}

const STATS = [
  { num: '247+', label: 'Aktif İlan' },
  { num: '1.200+', label: 'Şirket' },
  { num: '3', label: 'Ülke' },
  { num: 'AI', label: 'Eşleştirme' },
]

export default function Home() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [toast, setToast] = useState('')

  const fetchJobs = useCallback(async (f: Filters) => {
    setLoading(true)
    const params = new URLSearchParams()
    if (f.search) params.set('q', f.search)
    if (f.country !== 'all') params.set('country', f.country)
    if (f.type !== 'all') params.set('type', f.type)
    if (f.level !== 'all') params.set('level', f.level)
    if (f.techs.length > 0) params.set('techs', f.techs.join(','))
    if (f.remote) params.set('remote', 'true')
    if (f.new_only) params.set('new_only', 'true')

    try {
      const res = await fetch(`/api/jobs?${params}`)
      const data = await res.json()
      setJobs(data.jobs || [])
    } catch {
      setToast('Veri yüklenemedi.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchJobs(filters) }, [filters, fetchJobs])

  const handleSearch = () => {
    setFilters(f => ({ ...f, search }))
  }

  const handleFilterChange = (f: Filters) => {
    setFilters(f)
  }

  const activeFiltersCount = [
    filters.country !== 'all',
    filters.type !== 'all',
    filters.level !== 'all',
    filters.techs.length > 0,
    filters.remote,
    filters.visa,
    filters.new_only,
  ].filter(Boolean).length

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* NAV */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(10,10,18,0.85)', backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        padding: '0 24px', height: 56,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 8,
            background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 13, color: '#fff',
          }}>TJ</div>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>TechJobs Hub</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn-ghost" style={{ fontSize: 12 }}>Giriş Yap</button>
          <button className="btn-primary" style={{ fontSize: 12 }}>Kayıt Ol</button>
        </div>
      </nav>

      {/* HERO */}
      <div className="grid-bg" style={{
        padding: '60px 24px 50px',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Glow orbs */}
        <div style={{ position: 'absolute', top: '20%', left: '15%', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.12), transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: '30%', right: '10%', width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(96,165,250,0.08), transparent 70%)', pointerEvents: 'none' }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 14px', borderRadius: 999, background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)', marginBottom: 20 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80', display: 'inline-block' }} className="pulse-slow" />
            <span style={{ fontSize: 12, color: '#a5b4fc', fontFamily: 'var(--font-mono)' }}>Canlı · Her 6 saatte güncellenir</span>
          </div>

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(28px, 5vw, 52px)', fontWeight: 800, lineHeight: 1.15, marginBottom: 16, letterSpacing: '-1px' }}>
            BT Öğrencileri için<br />
            <span style={{ background: 'linear-gradient(135deg, #818cf8, #60a5fa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              İş İlanları Platformu
            </span>
          </h1>

          <p style={{ fontSize: 16, color: 'var(--text-secondary)', maxWidth: 520, margin: '0 auto 32px', lineHeight: 1.7 }}>
            Almanya, Türkiye ve İngiltere'deki teknoloji şirketlerinden staj, part-time ve tam zamanlı ilanlar — tek platformda
          </p>

          {/* Search bar */}
          <div style={{ display: 'flex', gap: 8, maxWidth: 580, margin: '0 auto 40px', flexWrap: 'wrap' }}>
            <input
              type="search"
              placeholder="Pozisyon, şirket veya teknoloji ara..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              style={{ flex: 1, minWidth: 200, fontSize: 14 }}
            />
            <button className="btn-primary" onClick={handleSearch} style={{ padding: '10px 24px', whiteSpace: 'nowrap' }}>
              Ara →
            </button>
          </div>

          {/* Stats */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 32, flexWrap: 'wrap' }}>
            {STATS.map(({ num, label }) => (
              <div key={label} style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>{num}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px', display: 'grid', gridTemplateColumns: '240px 1fr', gap: 24 }}>

        {/* Sidebar (desktop) */}
        <div style={{ display: 'block' }}>
          <FilterSidebar filters={filters} onChange={handleFilterChange} />
        </div>

        {/* Job list */}
        <div>
          {/* Toolbar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
            <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              <strong style={{ color: 'var(--text-primary)' }}>{jobs.length}</strong> ilan bulundu
              {activeFiltersCount > 0 && (
                <span style={{ marginLeft: 8, fontSize: 11, padding: '2px 8px', borderRadius: 999, background: 'rgba(99,102,241,0.15)', color: '#a5b4fc' }}>
                  {activeFiltersCount} filtre aktif
                </span>
              )}
            </div>
            <select
              style={{ width: 'auto', padding: '6px 12px', fontSize: 13 }}
              onChange={e => {
                if (e.target.value === 'match') setJobs(j => [...j].sort((a, b) => (b.match_score || 0) - (a.match_score || 0)))
                if (e.target.value === 'new') setJobs(j => [...j].sort((a, b) => b.posted_at.localeCompare(a.posted_at)))
              }}
            >
              <option value="match">AI Eşleşme Skoru</option>
              <option value="new">En Yeni</option>
            </select>
          </div>

          {/* Cards */}
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, gap: 12 }}>
              <div className="spinner" />
              <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>İlanlar yükleniyor...</span>
            </div>
          ) : jobs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 24px', color: 'var(--text-muted)', fontSize: 14 }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>🔍</div>
              <div>Sonuç bulunamadı. Filtreleri genişletmeyi deneyin.</div>
            </div>
          ) : (
            <div className="stagger" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {jobs.map((job, i) => <JobCard key={job.id} job={job} index={i} />)}
            </div>
          )}
        </div>
      </div>

      {/* FOOTER */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 12, marginTop: 40 }}>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 4 }}>TechJobs Hub</div>
        <div>BT öğrencileri için · DE · TR · UK · © 2025</div>
      </footer>

      {toast && (
        <div className="toast" onClick={() => setToast('')}>{toast}</div>
      )}
    </div>
  )
}
