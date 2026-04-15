import { Inter } from 'next/font/google'
import './globals.css'
import { TooltipProvider } from "@/components/ui/tooltip"

const inter = Inter({ subsets: ['latin'], variable: '--iq-font-loaded' })

export const metadata = {
  title: { default: 'IronQuest — Level Up Your Training', template: '%s — IronQuest' },
  description: 'Gamified gym workout tracking. Earn XP, climb rank tiers, complete challenges, and dominate the leaderboard.',
  keywords: ['gym', 'workout', 'fitness', 'gamified', 'XP', 'leaderboard', 'tracking'],
  openGraph: {
    title: 'IronQuest — Every Workout is a Quest',
    description: 'Earn XP, climb ranks, and conquer challenges at the gym.',
    siteName: 'IronQuest',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} dark`}>
      <body className="antialiased bg-background text-foreground">
        <TooltipProvider>
          {children}
        </TooltipProvider>
      </body>
    </html>
  )
}
