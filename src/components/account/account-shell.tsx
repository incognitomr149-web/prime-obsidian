import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { AccountSidebar } from "@/components/account/account-sidebar";
import { cn } from "@/lib/utils";

/**
 * Server-side wrapper for authenticated account pages. Renders the
 * StorefrontShell (header + footer) and a sticky sidebar + content layout.
 */
export function AccountShell({
  children,
  isAdmin,
  className,
}: {
  children: React.ReactNode;
  isAdmin?: boolean;
  className?: string;
}) {
  return (
    <StorefrontShell>
      <div className="mx-auto w-full max-w-7xl px-5 pb-16 pt-28 sm:px-8 lg:pt-32">
        <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-28">
              <AccountSidebar isAdmin={isAdmin} />
            </div>
          </aside>
          <div className={cn("min-w-0", className)}>{children}</div>
        </div>
      </div>
    </StorefrontShell>
  );
}
