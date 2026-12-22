import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type TableColumn<Row> = {
  id: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  className?: string;
};

type DataTableProps<Row> = {
  columns: TableColumn<Row>[];
  rows: Row[];
  getRowId: (row: Row) => string;
  label: string;
  emptyMessage?: string;
  className?: string;
};

function DataTable<Row>({
  columns,
  rows,
  getRowId,
  label,
  emptyMessage = "Nothing to show yet.",
  className,
}: DataTableProps<Row>) {
  return (
    <div
      className={cn(
        "w-full overflow-x-auto rounded-2xl border border-border bg-card",
        className,
      )}
    >
      <table className="w-full min-w-[560px] border-collapse text-left text-sm">
        <caption className="sr-only">{label}</caption>
        <thead className="bg-muted/70 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <tr>
            {columns.map((column) => (
              <th
                key={column.id}
                scope="col"
                className={cn("px-4 py-3.5 sm:px-5", column.className)}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.length ? (
            rows.map((row) => (
              <tr
                key={getRowId(row)}
                className="transition-colors hover:bg-muted/40"
              >
                {columns.map((column) => (
                  <td
                    key={column.id}
                    className={cn("px-4 py-4 sm:px-5", column.className)}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={Math.max(columns.length, 1)}
                className="px-5 py-12 text-center text-sm text-muted-foreground"
              >
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export { DataTable, type TableColumn };
