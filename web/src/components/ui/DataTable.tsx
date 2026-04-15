
import { Fragment } from "react";
import { L, V, B } from "./typography";

export interface Column<T> {
  key: string;
  label: string;
  align?: "left" | "right" | "center";
  render?: (row: T, index: number) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  onRowClick?: (row: T, index: number) => void;
  /** Key extractor for React keys */
  rowKey?: (row: T) => string;
  /** Which row key is currently expanded */
  expandedKey?: string | null;
  /** Render expanded content below a row */
  renderExpanded?: (row: T) => React.ReactNode;
  className?: string;
}

export function DataTable<T>({ columns, data, onRowClick, rowKey, expandedKey, renderExpanded, className = "" }: DataTableProps<T>) {
  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className={`w-full ${B}`}>
        <thead>
          <tr style={{ color: "var(--text-muted)" }}>
            {columns.map((col) => (
              <th
                key={col.key}
                className={`${L} px-3 py-1.5 ${col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "text-left"}`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => {
            const key = rowKey ? rowKey(row) : String(i);
            const isExpanded = expandedKey != null && key === expandedKey;
            return (
              <Fragment key={key}>
                <tr
                  className={`${onRowClick ? "cursor-pointer" : ""} transition-colors`}
                  style={{ background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)" }}
                  onMouseEnter={(e) => e.currentTarget.style.background = "var(--bg-hover)"}
                  onMouseLeave={(e) => e.currentTarget.style.background = i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)"}
                  onClick={() => onRowClick?.(row, i)}
                >
                  {columns.map((col) => {
                    const align = col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "text-left";
                    return (
                      <td key={col.key} className={`px-3 py-2 ${align}`}>
                        {col.render
                          ? col.render(row, i)
                          : <span className={V} style={{ color: "var(--text-secondary)" }}>
                              {String((row as Record<string, unknown>)[col.key] ?? "")}
                            </span>
                        }
                      </td>
                    );
                  })}
                </tr>
                {isExpanded && renderExpanded && (
                  <tr>
                    <td colSpan={columns.length} style={{ padding: 0 }}>
                      {renderExpanded(row)}
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
          {data.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-3 py-8 text-center" style={{ color: "var(--text-muted)" }}>
                No data
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
