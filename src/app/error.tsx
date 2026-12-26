"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import AuthScreen, { AuthIcon } from "@/components/AuthScreen";
import Button from "@/components/ui/Button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <AuthScreen
      embedded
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
        <Button fullWidth onClick={() => retry()}>
          Try again
        </Button>
        {/* A full load on purpose: it starts the crashed app fresh. */}
        {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination */}
        <Button variant="ghost" fullWidth onClick={() => window.location.assign("/")}>
          Go to Home
        </Button>
      </div>
    </AuthScreen>
  );
}
