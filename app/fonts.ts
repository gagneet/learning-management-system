import { Lexend, Atkinson_Hyperlegible, JetBrains_Mono } from 'next/font/google';

export const lexend = Lexend({
  subsets: ['latin'],
  variable: '--font-lexend',
  display: 'swap',
});

// Student pages only (font-read), so not preloaded on staff and public pages (AUD-performance-2).
export const atkinson = Atkinson_Hyperlegible({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-atkinson',
  display: 'swap',
  preload: false,
});

// Times, counts, axis labels and uppercase eyebrows (redesign tokens).
export const jetbrains = JetBrains_Mono({
  weight: ['400', '500'],
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});
