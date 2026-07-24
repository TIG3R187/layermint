import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import NavBar from '../components/NavBar';
import '../styles/globals.css';

export const metadata: Metadata = {
  title: 'Layermint',
  description: 'AI-powered browser customization that lets you rewrite the web you use every day.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: '/apple-icon.png',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="app-shell min-h-screen">
        <NavBar />
        {children}
      </body>
    </html>
  );
}
