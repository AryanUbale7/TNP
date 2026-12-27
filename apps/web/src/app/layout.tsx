import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { icons: { icon: '/images/logo.webp' },
  title: 'SLRTCE | Training & Placement Cell',
  description: 'Explore SLRTCE training resources, placement announcements and higher education guidance.',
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
