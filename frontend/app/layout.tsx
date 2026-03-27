import type { Metadata } from 'next'
import { Syne, DM_Mono, DM_Sans } from 'next/font/google'
import './globals.css'

const syne = Syne({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400', '600', '700', '800'],
})

const dmMono = DM_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['300', '400', '500'],
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  weight: ['300', '400', '500'],
})

export const metadata: Metadata = {
  title: 'CareerMind — AI Career OS for Engineers',
  description: 'Know your market worth, find the right roles, and walk into every application prepared. Built for serious engineers.',
  openGraph: {
    title: 'CareerMind — AI Career OS',
    description: 'The unfair advantage for engineers who are serious about what\'s next.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className={`${syne.variable} ${dmMono.variable} ${dmSans.variable} font-body bg-ink text-text antialiased`}>
        {children}
      </body>
    </html>
  )
}
