'use client'
import { Filters } from '../lib/types'

const TECHS = ['Python', 'JavaScript', 'TypeScript', 'Java', 'React', 'Vue.js', 'Node.js', 'SQL', 'AWS', 'Docker', 'Kubernetes', 'Go', 'Rust', 'C#', 'Swift', 'Kotlin', 'PyTorch', 'TensorFlow']

interface Props {
  filters: Filters
  onChange: (f: Filters) => void
}

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <div className={`toggle-track${on ? ' on' : ''}`} onClick={onToggle}>
      <div className="toggle-thumb" />
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 22 }}>
      <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '1px', color: 'var(--text-muted)', marginBottom: 10, fontFamily: 'var(--font-display)' }}>
        {title}
      </div>
      {children}
    </div>
  )
}

export default function FilterSidebar({ filters, onChange }: Props) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch })

  const toggleTech = (t: string) => {
    const techs = filters.techs.includes(t)
      ? filters.techs.filter(x => x !== t)
      : [...filters.techs, t]
    set({ techs })
  }

  return (
    <div style={{ position: 'sticky', top: 24 }}>
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14 }}>Filtreler</span>
          <button
            onClick={() => onChange({ search: '', country: 'all', type: 'all', level: 'all', techs: [], remote: false, visa: false, new_only: false })}
            style={{ fontSize: 11, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
          >
            Temizle
          </button>
        </div>

        <Section title="ÜLKE">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {(['all', 'DE', 'TR', 'UK'] as const).map(c => (
              <button
                key={c}
                className={`chip${filters.country === c ? ' active' : ''}`}
                onClick={() => set({ country: c })}
                style={{ textAlign: 'left', borderRadius: 8 }}
              >
                {c === 'all' ? '🌍 Tümü' : c === 'DE' ? '🇩🇪 Almanya' : c === 'TR' ? '🇹🇷 Türkiye' : '🇬🇧 İngiltere'}
              </button>
            ))}
          </div>
        </Section>

        <Section title="İŞ TÜRÜ">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {(['all', 'Staj', 'Part-time', 'Tam Zamanlı', 'Uzaktan'] as const).map(t => (
              <button key={t} className={`chip${filters.type === t ? ' active' : ''}`} onClick={() => set({ type: t })}>
                {t === 'all' ? 'Tümü' : t}
              </button>
            ))}
          </div>
        </Section>

        <Section title="SEVİYE">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {(['all', 'Junior', 'Mid', 'Senior'] as const).map(l => (
              <button key={l} className={`chip${filters.level === l ? ' active' : ''}`} onClick={() => set({ level: l })}>
                {l === 'all' ? 'Tümü' : l}
              </button>
            ))}
          </div>
        </Section>

        <Section title="TEKNOLOJİ">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {TECHS.map(t => (
              <button key={t} className={`chip${filters.techs.includes(t) ? ' active' : ''}`} onClick={() => toggleTech(t)} style={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}>
                {t}
              </button>
            ))}
          </div>
        </Section>

        <Section title="TERCIHLER">
          {[
            { label: 'Sadece yeni ilanlar', key: 'new_only' as const },
            { label: 'Uzaktan çalışma', key: 'remote' as const },
            { label: 'Visa sponsorluğu', key: 'visa' as const },
          ].map(({ label, key }) => (
            <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</span>
              <Toggle on={filters[key] as boolean} onToggle={() => set({ [key]: !filters[key] })} />
            </div>
          ))}
        </Section>
      </div>
    </div>
  )
}
