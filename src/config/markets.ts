import type { Market } from '@/animations/experienceStore';

/**
 * Digital markets shown on the globe. The figures are illustrative
 * demonstration copy, not Adwordix client data.
 */
export const MARKETS: Market[] = [
  { id: 'nyc', name: 'New York', lat: 40.71, lng: -74.0, searches: 'High-intent B2B & finance', insight: 'Competitive SERPs; authority and E-E-A-T decide the top three.' },
  { id: 'sfo', name: 'San Francisco', lat: 37.77, lng: -122.42, searches: 'SaaS & AI tooling', insight: 'Early adopters of AI answer engines — GEO matters here first.' },
  { id: 'tor', name: 'Toronto', lat: 43.65, lng: -79.38, searches: 'Fintech & real estate', insight: 'Bilingual intent; local packs drive a large share of clicks.' },
  { id: 'sao', name: 'São Paulo', lat: -23.55, lng: -46.63, searches: 'Ecommerce & marketplaces', insight: 'Mobile-first discovery; Core Web Vitals are a ranking lever.' },
  { id: 'lon', name: 'London', lat: 51.51, lng: -0.13, searches: 'Fintech & professional services', insight: 'Dense competition; topical authority beats volume.' },
  { id: 'ber', name: 'Berlin', lat: 52.52, lng: 13.4, searches: 'B2B SaaS & mobility', insight: 'Privacy-aware audiences; first-party content wins trust.' },
  { id: 'dxb', name: 'Dubai', lat: 25.2, lng: 55.27, searches: 'Real estate & travel', insight: 'Multilingual SEO across English and Arabic queries.' },
  { id: 'lag', name: 'Lagos', lat: 6.52, lng: 3.38, searches: 'Fintech & logistics', insight: 'Fast-growing search volume with low content saturation.' },
  { id: 'bom', name: 'Mumbai', lat: 19.08, lng: 72.88, searches: 'Ecommerce, fintech, edtech', insight: 'Voice and vernacular queries are reshaping intent.' },
  { id: 'blr', name: 'Bengaluru', lat: 12.97, lng: 77.59, searches: 'SaaS & developer tools', insight: 'Global SaaS teams targeting US and EU demand.' },
  { id: 'sin', name: 'Singapore', lat: 1.35, lng: 103.82, searches: 'Regional HQs & fintech', insight: 'Gateway to APAC; hreflang and regional targeting are key.' },
  { id: 'tyo', name: 'Tokyo', lat: 35.68, lng: 139.69, searches: 'Retail & consumer tech', insight: 'Localisation must go beyond translation.' },
  { id: 'syd', name: 'Sydney', lat: -33.87, lng: 151.21, searches: 'Travel & local services', insight: 'Local SEO and Google Business Profiles dominate.' },
];

/** Market pairs connected by animated data arcs. */
export const ROUTES: [string, string][] = [
  ['nyc', 'lon'], ['sfo', 'tyo'], ['lon', 'bom'], ['bom', 'sin'], ['sin', 'syd'],
  ['nyc', 'sao'], ['lon', 'ber'], ['ber', 'dxb'], ['dxb', 'blr'], ['sfo', 'nyc'],
  ['lon', 'lag'], ['tor', 'lon'], ['blr', 'sfo'], ['tyo', 'sin'], ['sao', 'lag'],
  ['dxb', 'sin'], ['nyc', 'ber'], ['bom', 'syd'],
];
