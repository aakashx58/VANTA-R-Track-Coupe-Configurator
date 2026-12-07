import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'VANTA R — Track Coupe Configurator',
  description:
    'Four-step interactive sports-car configurator for the VANTA R track coupe with scripted camera, wheel-spin, and circle-reveal transitions.',
  openGraph: {
    title: 'VANTA R — Track Coupe Configurator',
    description:
      'Four-step interactive sports-car configurator for the VANTA R track coupe with scripted camera, wheel-spin, and circle-reveal transitions.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'VANTA R — Track Coupe Configurator',
    description:
      'Four-step interactive sports-car configurator for the VANTA R track coupe with scripted camera, wheel-spin, and circle-reveal transitions.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
