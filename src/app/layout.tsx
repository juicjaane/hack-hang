import type { Metadata } from 'next';
import { Nav } from '@/components/Nav';
import './globals.css';

export const metadata: Metadata = { title: 'CMU AI Life Copilot', description: 'One copilot that rebalances your week across everything.' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col"><Nav /><main className="mx-auto w-full max-w-6xl p-6">{children}</main></body>
    </html>
  );
}
