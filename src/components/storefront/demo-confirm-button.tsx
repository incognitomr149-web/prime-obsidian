"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

/**
 * Renders inside the order detail page (server component). When clicked,
 * POSTs to /api/payments/demo/confirm then refreshes the route.
 */
export function DemoConfirmButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);

  function onClick() {
    setBusy(true);
    startTransition(async () => {
      try {
        const res = await fetch("/api/payments/demo/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId }),
        });
        const json = await res.json();
        if (!res.ok) {
          toast.error(json.error ?? "Could not confirm");
          setBusy(false);
          return;
        }
        toast.success("Order marked as paid (demo)");
        router.refresh();
      } catch {
        toast.error("Network error");
        setBusy(false);
      }
    });
  }

  return (
    <Button
      type="button"
      onClick={onClick}
      disabled={busy || pending}
      className="mt-3 h-10 w-full rounded-full bg-foreground text-background hover:opacity-90"
    >
      {busy || pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Confirming…
        </>
      ) : (
        <>
          <CheckCircle2 className="mr-2 h-4 w-4" />
          Mark as paid (demo)
        </>
      )}
    </Button>
  );
}
