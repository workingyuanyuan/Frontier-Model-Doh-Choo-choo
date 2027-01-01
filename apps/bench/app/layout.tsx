import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import {
  DATA_INDEX_PATH,
  LLMS_TXT_PATH,
  METHODOLOGY_PATH,
  sitePath,
} from '../lib/site-paths';
import './globals.css';
import './leaderboard.css';

export const metadata: Metadata = {
  title: 'FM-DCC — Frontier Model Doh Choo-choo',
  description:
    'Compare frontier language models across capability, price, and source evidence.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <link
          rel="alternate"
          type="text/plain"
          href={sitePath(LLMS_TXT_PATH)}
          title="llms.txt: machine-readable index of this site's data"
        />
        <link
          rel="alternate"
          type="application/json"
          href={sitePath(DATA_INDEX_PATH)}
          title="Index of this site's JSON data files"
        />
        <link
          rel="alternate"
          type="text/markdown"
          href={sitePath(METHODOLOGY_PATH)}
          title="Methodology"
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(){var t;try{t=localStorage.getItem("fm-dcc-theme")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)})()',
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
