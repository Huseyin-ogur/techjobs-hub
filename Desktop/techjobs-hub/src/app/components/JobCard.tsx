'use client'
import { Job } from '../lib/types'
import { useState } from 'react'

const COUNTRY_FLAG: Record<string, string> = { DE: '🇩🇪', TR: '🇹🇷', UK: '🇬🇧' }
const COUNTRY_LABEL: Record<string, string> = { DE: 'Almanya', TR: 'Türkiye', UK: 'İngiltere' }

function initials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

const LOGO_COLORS = [
  ['#1e1b4b', '#818cf8'],
  ['#1a2744', '#60a5fa'],
  ['#1a2a1a', '#4ade80'],
  ['#2a1a1a', '#f87171'],
  ['#2a2010', '#facc15'],
]

function logoColor(company: string) {
  const idx = company.charCodeAt(0) % LOGO_COLORS.length
  return LOGO_COLORS[idx]
}

export default function JobCard({ job, index }: { job: Job; index: number }) {
  const [saved, setSaved] = useState(false)
  const [bg, text] = logoColor(job.company)

  return (
    <div
      className={`glow-card p-5 cursor-pointer select-none`}
      style={{ animationDelay: `${index * 0.05}s` }}
    >
      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 14 }}>
        {/* Logo */}
        <div style={{
          width: 46, height: 46, borderRadius: 12, flexShrink: 0,
          background: bg, color: text,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13,
          border: '1px solid rgba(255,255,255,0.06)',
        }}>
          {initials(job.company)}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
            {job.is_new && (
              <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 999, background: 'rgba(74,222,128,0.12)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.2)', letterSpacing: '0.5px' }}>
                YENİ
              </span>
            )}
            {job.is_featured && (
              <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 999, background: 'rgba(99,102,241,0.2)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.3)', letterSpacing: '0.5px' }}>
                ÖNERILEN
              </span>
            )}
          </div>
          <div style={{ fontSize: 15, fontWeight: 600, fontFamily: 'var(--font-display)', color: 'var(--text-primary)', marginBottom: 2, lineHeight: 1.3 }}>
            {job.title}
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{job.company} · {job.city}</div>
        </div>

        {/* Save */}
        <button
          onClick={(e) => { e.stopPropagation(); setSaved(!saved) }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: saved ? '#818cf8' : 'var(--text-muted)', padding: 4, lineHeight: 1, flexShrink: 0 }}
          title="Kaydet"
        >
          {saved ? '★' : '☆'}
        </button>
      </div>

      {/* Match bar */}
      {job.match_score && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>AI eşleşme skoru</span>
            <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: '#a5b4fc' }}>{job.match_score}%</span>
          </div>
          <div style={{ height: 3, background: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' }}>
            <div className="match-fill" style={{ width: `${job.match_score}%` }} />
          </div>
        </div>
      )}

      {/* Meta badges */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
        <span className={`chip badge-${job.country.toLowerCase()}`} style={{ cursor: 'default' }}>
          {COUNTRY_FLAG[job.country]} {COUNTRY_LABEL[job.country]}
        </span>
        <span className="chip" style={{ cursor: 'default', color: 'var(--text-secondary)' }}>{job.type}</span>
        <span className="chip" style={{ cursor: 'default', color: 'var(--text-secondary)' }}>{job.level}</span>
        {job.remote && <span className="chip" style={{ cursor: 'default', color: '#34d399', borderColor: 'rgba(52,211,153,0.3)' }}>Uzaktan</span>}
        {job.visa_sponsorship && <span className="chip" style={{ cursor: 'default', color: '#fbbf24', borderColor: 'rgba(251,191,36,0.3)' }}>Visa</span>}
      </div>

      {/* Skills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 10 }}>
        {job.skills.map(s => <span key={s} className="skill-tag">{s}</span>)}
      </div>

      {/* Description */}
      <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 14 }}>
        {job.description}
      </p>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
        <div>
          {job.salary && (
            <div style={{ fontSize: 14, fontWeight: 600, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
              {job.salary}
            </div>
          )}
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
            {job.posted_at} · {job.source}
          </div>
        </div>
        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={e => e.stopPropagation()}
          className="btn-primary"
          style={{ fontSize: 13, padding: '8px 18px', textDecoration: 'none' }}
        >
          Başvur →
        </a>
      </div>
    </div>
  )
}
