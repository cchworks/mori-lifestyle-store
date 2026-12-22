"use client";

import { useEffect } from "react";
import { HTML_LANG, t } from "@/lib/i18n";
import "./globals.css";

/**
 * Last-resort boundary for errors in the root layout. It replaces the whole
 * document, so it brings its own <html>/<body> and stays dependency-free.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang={HTML_LANG}>
      <body className="grid min-h-dvh place-items-center bg-canvas p-6 text-fg">
        <title>{t.globalError.metaTitle}</title>
        <main className="flex max-w-md flex-col items-center gap-4 text-center">
          <h1 className="text-h2 font-extrabold text-fg-strong">{t.globalError.title}</h1>
          <p className="text-fg-muted">{t.globalError.body}</p>
          <button
            type="button"
            onClick={() => retry()}
            className="h-12 rounded-full bg-primary px-6 font-bold text-on-primary focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {t.globalError.retry}
          </button>
        </main>
      </body>
    </html>
  );
}
