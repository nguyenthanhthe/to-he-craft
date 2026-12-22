import type { Viewport } from 'next';
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-sans',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
});

const fraunces = Fraunces({
  variable: '--font-display',
  subsets: ['latin', 'vietnamese'],
  weight: ['600', '700', '800'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
});

export const ROOT_HTML_CLASS = `${jakarta.variable} ${fraunces.variable} ${jetbrainsMono.variable} h-full antialiased`;

export const SHARED_VIEWPORT: Viewport = {
  themeColor: '#1E1008',
  // Lock light UI on Safari iOS (prevents Safari auto-dark per-site).
  colorScheme: 'light',
};
