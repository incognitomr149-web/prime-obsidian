import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export type DataTableColumn<T> = {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  className?: string;
  headClassName?: string;
  align?: "left" | "right" | "center";
};

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  empty,
  className,
  onRowClick,
}: {
  columns: DataTableColumn<T>[];
  rows: T[];
  empty?: React.ReactNode;
  className?: string;
  onRowClick?: (row: T) => void;
}) {
  return (
    <div className={cn("overflow-x-auto scrollbar-luxe", className)}>
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-white/10 text-left">
            {columns.map((c) => (
              <th
                key={c.key}
                className={cn(
                  "px-4 py-3 text-[10px] font-semibold uppercase tracking-wide-luxe text-white/45",
                  c.align === "right" && "text-right",
                  c.align === "center" && "text-center",
                  c.headClassName,
                )}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center text-white/40">
                {empty ?? "No records found."}
              </td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  "border-b border-white/5 transition-colors",
                  i % 2 === 1 && "bg-white/[0.015]",
                  onRowClick && "cursor-pointer hover:bg-white/5",
                )}
              >
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={cn(
                      "px-4 py-3 text-white/80",
                      c.align === "right" && "text-right",
                      c.align === "center" && "text-center",
                      c.className,
                    )}
                  >
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function DataTableCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <Card className={cn("overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md", className)}>
      {children}
    </Card>
  );
}
