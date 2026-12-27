import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'College Training & Placement Portal',
  description: 'Phase 1A local-first scaffold for the College T&P Management Portal.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
