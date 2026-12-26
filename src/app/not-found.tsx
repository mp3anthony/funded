import Link from "next/link";
import { FileQuestion } from "lucide-react";
import AuthScreen, { AuthIcon } from "@/components/AuthScreen";
import { buttonClasses } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <AuthScreen
      embedded
      title="Page not found"
      icon={
        <AuthIcon>
          <FileQuestion className="h-8 w-8" aria-hidden="true" />
        </AuthIcon>
      }
    >
      <div className="space-y-5 text-center">
        <p className="text-sm leading-relaxed text-muted">This page doesn&apos;t exist or has moved.</p>
        <Link href="/" className={buttonClasses({ fullWidth: true })}>
          Go to Home
        </Link>
      </div>
    </AuthScreen>
  );
}
