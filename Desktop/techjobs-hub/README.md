# TechJobs Hub 🚀

BT öğrencileri için Almanya 🇩🇪, Türkiye 🇹🇷 ve İngiltere 🇬🇧'deki IT iş ilanı platformu.

## GitHub → Vercel Deploy (5 adım)

### 1. GitHub'a yükle

```bash
git init
git add .
git commit -m "ilk commit"
```

GitHub.com'da yeni repo oluştur, sonra:

```bash
git remote add origin https://github.com/KULLANICI_ADIN/techjobs-hub.git
git branch -M main
git push -u origin main
```

### 2. Vercel'e deploy et

1. vercel.com → GitHub ile giriş yap
2. "Add New Project" → GitHub reposunu seç
3. Framework: Next.js (otomatik algılanır)
4. Root Directory: . (değiştirme)
5. "Deploy" butonuna bas

Site yayında! Scraper olmadan mock verilerle sorunsuz çalışır.

## Scraper Deploy (Railway.app — ücretsiz)

1. railway.app → "New Project" → GitHub repo seç
2. Root Directory: scraper
3. Environment Variables:
   - SCRAPER_API_KEY=gizli-anahtar
   - PORT=8000
4. Deploy → URL'yi kopyala

Vercel → Settings → Environment Variables:
- SCRAPER_API_URL = https://your-scraper.up.railway.app
- SCRAPER_API_KEY = gizli-anahtar (aynısı)

Sonra Vercel'de Redeploy yap.

## Lokal geliştirme

```bash
npm install
npm run dev
```
