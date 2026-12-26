"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import AuthScreen, { AuthIcon } from "@/components/AuthScreen";
import Button from "@/components/ui/Button";
import "./globals.css";

/** Crash page for a failure in the root layout itself, so it draws its own document. */
export default function GlobalError({ error }: { error: unknown }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // The app's theme pick lives in AppContext, which is gone here: read it again.
  useEffect(() => {
    try {
      const theme = localStorage.getItem("theme");
      if (theme === "light" || theme === "dark") document.documentElement.classList.add(theme);
    } catch {
      // Storage blocked: follow the phone's theme.
    }
  }, []);

  return (
    <html lang="en">
      {/* Next drops its own viewport and title here; keep in step with layout.tsx. */}
      <head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"
        />
        <title>Funded</title>
      </head>
      <body className="bg-background text-foreground font-body">
        <AuthScreen
          title="Something went wrong"
          icon={
            <AuthIcon>
              <AlertTriangle className="h-8 w-8" aria-hidden="true" />
            </AuthIcon>
          }
        >
          <div className="space-y-3 text-center">
            <p className="pb-2 text-sm leading-relaxed text-muted">
              This page couldn&apos;t load. Try again, or go back to Home.
            </p>
            <Button fullWidth onClick={() => window.location.reload()}>
              Try again
            </Button>
            {/* A full load on purpose: it starts the crashed app fresh. */}
            {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination */}
            <Button variant="ghost" fullWidth onClick={() => window.location.assign("/")}>
              Go to Home
            </Button>
          </div>
        </AuthScreen>
      </body>
    </html>
  );
}
