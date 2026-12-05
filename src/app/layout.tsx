import type { Metadata } from 'next';
import { Inter, Geist_Mono } from 'next/font/google';
import { Nav } from '@/components/Nav';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });

export const metadata: Metadata = {
  title: 'Margin — CMU AI Life Copilot',
  description: 'One copilot that rebalances your week across classes, recruiting, health, money and friends — and shows its work before it changes anything.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`h-full antialiased ${inter.variable} ${geistMono.variable}`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Nav />
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">{children}</main>
        <footer className="border-t border-(--border) px-6 py-6 text-xs ml-muted">
          Margin — student project, seeded demo. Read-only by default, nothing without your OK.
        </footer>
      </body>
    </html>
  );
}
