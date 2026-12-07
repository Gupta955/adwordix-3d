export const SITE = {
  name: 'Adwordix',
  // Replace with the production domain before launch.
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.adwordix.com',
};

/**
 * Prototype navigation points at the story chapters on this page.
 * Phase 4 swaps these for the full route map (/services, /industries, …).
 */
export const NAV = [
  { label: 'Digital World', href: '#scene-world' },
  { label: 'Search Ecosystem', href: '#scene-search' },
  { label: 'AI Search', href: '#scene-exit' },
  { label: 'Free Audit', href: '#audit' },
];
