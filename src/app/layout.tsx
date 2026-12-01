import type { Metadata, Viewport } from 'next';
import { AdsLoader } from '@/components/AdSlot';
import './globals.css';

export const metadata: Metadata = {
  title: 'SmartAudioBook — Écoute tes livres partout',
  description:
    'Transformez vos PDF, EPUB, DOCX et TXT en livres audio. Bibliothèque personnelle, lecteur intelligent, voix naturelles, synchronisation de la progression.',
  applicationName: 'SmartAudioBook',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'SmartAudioBook'
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' }
    ],
    apple: '/icon-180.png'
  }
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F6F7F5' },
    { media: '(prefers-color-scheme: dark)', color: '#0C0E12' }
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover'
};

const themeScript = `(function(){try{var t=localStorage.getItem('sab-theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(t==='dark'||(!t&&d)){document.documentElement.classList.add('dark')}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <AdsLoader />
      </head>
      <body>{children}</body>
    </html>
  );
}
