import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/inter';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@/styles/globals.css';
import { SITE } from '@/config/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: 'Adwordix — AI-Powered SEO & Digital Growth Agency',
    template: '%s | Adwordix',
  },
  description:
    'From Google rankings to AI-powered discovery, Adwordix helps businesses dominate the digital ecosystem through intelligent SEO, GEO, AEO and performance marketing.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: 'Adwordix',
    title: 'Adwordix — We Engineer Digital Growth',
    description: 'AI-powered SEO, GEO and AEO for brands that want to be found everywhere people search.',
    url: SITE.url,
  },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#05070D',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
