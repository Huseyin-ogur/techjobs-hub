import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'TechJobs Hub — BT Öğrencileri için İş İlanları',
  description: 'Almanya, Türkiye ve İngiltere\'deki teknoloji şirketlerinden güncel iş ilanları. Staj, part-time ve tam zamanlı pozisyonlar.',
  openGraph: {
    title: 'TechJobs Hub',
    description: 'BT öğrencileri için DE/TR/UK iş ilanı platformu',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  )
}
