"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function VerifyEmailClient() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">(token ? "loading" : "error");
  const [message, setMessage] = useState<string>(
    token ? "Verifying your email…" : "No verification token was provided.",
  );

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const json = (await res.json()) as {
          success: boolean;
          error?: string;
          details?: { form?: string };
          data?: { email?: string };
        };
        if (cancelled) return;
        if (res.ok && json.success) {
          setStatus("success");
          setMessage("Your email has been verified. Welcome to OBSIDIAN.");
        } else {
          setStatus("error");
          setMessage(
            json.details?.form ?? json.error ?? "This verification link is invalid or has expired.",
          );
        }
      } catch {
        if (cancelled) return;
        setStatus("error");
        setMessage("Network error. Please try again.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="space-y-6 text-center">
      <div
        className={
          status === "success"
            ? "mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-100"
            : status === "error"
              ? "mx-auto grid h-12 w-12 place-items-center rounded-full bg-rose-100"
              : "mx-auto grid h-12 w-12 place-items-center rounded-full bg-black/5"
        }
      >
        {status === "loading" && <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />}
        {status === "success" && <CheckCircle2 className="h-6 w-6 text-emerald-600" />}
        {status === "error" && <XCircle className="h-6 w-6 text-rose-600" />}
      </div>

      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          {status === "success" ? "Email verified" : status === "error" ? "Verification failed" : "Verifying…"}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">{message}</p>
      </div>

      {status === "success" && (
        <Button
          onClick={() => {
            router.refresh();
            router.push("/account");
          }}
          className="h-11 rounded-full bg-primary px-6 text-primary-foreground"
        >
          Continue to account
        </Button>
      )}
      {status !== "success" && (
        <Link
          href="/account"
          className="inline-block text-xs text-muted-foreground underline-offset-4 hover:underline"
        >
          Back to account
        </Link>
      )}
    </div>
  );
}
