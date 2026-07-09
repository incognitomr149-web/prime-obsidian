"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";

/**
 * Reads `?paid=1` (and optional `?demo=1`) on the order detail page and
 * shows a success toast on mount. Uses window.location rather than
 * useSearchParams to avoid the Suspense-boundary requirement.
 */
export function OrderPaidToast() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paid = params.get("paid");
    const demo = params.get("demo");
    if (paid === "1") {
      if (demo === "1") {
        toast.success("Order confirmed (demo mode)", {
          description: "Payment was simulated for demonstration purposes.",
          icon: <CheckCircle2 className="h-4 w-4" />,
        });
      } else {
        toast.success("Payment received", {
          description: "Thank you for your order. A confirmation has been sent.",
          icon: <CheckCircle2 className="h-4 w-4" />,
        });
      }
    } else if (paid === "0") {
      toast.error("Payment could not be completed", {
        description: "Please try again or contact concierge for assistance.",
      });
    }
  }, []);

  return null;
}
