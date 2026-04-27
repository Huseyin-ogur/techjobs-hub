/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    SCRAPER_API_URL: process.env.SCRAPER_API_URL || '',
    SCRAPER_API_KEY: process.env.SCRAPER_API_KEY || '',
  },
}

module.exports = nextConfig
