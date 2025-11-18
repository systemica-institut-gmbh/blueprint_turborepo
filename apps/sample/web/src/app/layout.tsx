import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Source_Serif_4 } from 'next/font/google';
import { ThemeProvider } from '@repo/components';
import './globals.css';
import { LayoutContent } from './LayoutContent';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const interDisplay = Inter({
  subsets: ['latin'],
  weight: 'variable',
  variable: '--font-inter-display',
  display: 'swap',
  axes: ['opsz'],
});

const sourceSerif4 = Source_Serif_4({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-source-serif-4',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Sample App - Blueprint',
  description: 'Sample application with Blueprint components and API integration',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${interDisplay.variable} ${sourceSerif4.variable} font-inter`} suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <LayoutContent>{children}</LayoutContent>
        </ThemeProvider>
      </body>
    </html>
  );
}
