/**
 * export.ts — CSV & Excel export helpers for BB-Terminal financial tables.
 *
 * Usage:
 *   import { exportCsv, exportExcel } from "@/lib/export";
 *   exportCsv(rows, columns, "HP_AAPL");
 *   exportExcel(rows, columns, "HP_AAPL");
 *
 * `columns` is an array of { key, label } where key matches a property on each row.
 * Both functions trigger a browser "Save As" download — no server round-trip.
 */

export interface ExportColumn<T> {
  /** Property key on the row object */
  key: keyof T;
  /** Column header shown in the file */
  label: string;
}

// ── Internal: convert rows → 2-D string array ────────────────────────────────
function toGrid<T extends object>(
  rows: T[],
  columns: ExportColumn<T>[]
): string[][] {
  const header = columns.map((c) => c.label);
  const body = rows.map((row) =>
    columns.map((c) => {
      const v = row[c.key];
      if (v === null || v === undefined) return "";
      return String(v);
    })
  );
  return [header, ...body];
}

// ── Internal: trigger download ───────────────────────────────────────────────
function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  // Cleanup — revokeObjectURL after the event loop drains
  setTimeout(() => {
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }, 100);
}

// ── CSV export ───────────────────────────────────────────────────────────────
/**
 * Downloads a UTF-8 CSV file (with BOM so Excel opens it correctly).
 * @param rows   Array of data objects
 * @param columns Column definitions
 * @param basename File name without extension (e.g. "HP_AAPL")
 */
export function exportCsv<T extends object>(
  rows: T[],
  columns: ExportColumn<T>[],
  basename: string
): void {
  const grid = toGrid(rows, columns);
  // RFC 4180: fields containing commas/quotes/newlines must be double-quoted
  const escape = (s: string) =>
    /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  const csv = grid.map((row) => row.map(escape).join(",")).join("\r\n");
  // UTF-8 BOM (﻿) — makes Excel auto-detect encoding correctly
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  triggerDownload(blob, `${basename}.csv`);
}

// ── Excel export (XLSX via SheetJS) ─────────────────────────────────────────
/**
 * Downloads a real .xlsx file using SheetJS (xlsx npm package).
 * Falls back to CSV if SheetJS is not available.
 */
export async function exportExcel<T extends object>(
  rows: T[],
  columns: ExportColumn<T>[],
  basename: string
): Promise<void> {
  let XLSX: typeof import("xlsx") | undefined;
  try {
    XLSX = await import("xlsx");
  } catch {
    // SheetJS not installed — degrade gracefully to CSV
    console.warn("[BB-Terminal] xlsx package not found, falling back to CSV.");
    exportCsv(rows, columns, basename);
    return;
  }

  const grid = toGrid(rows, columns);
  const ws = XLSX.utils.aoa_to_sheet(grid);

  // Auto-width: measure max char length per column
  const colWidths = columns.map((c, i) => ({
    wch: Math.min(
      40,
      Math.max(
        c.label.length,
        ...rows.map((r) => String(r[c.key] ?? "").length)
      ) + 2
    ),
    // Column index unused here but kept for clarity
    _i: i,
  }));
  ws["!cols"] = colWidths;

  // Bold header row
  const range = XLSX.utils.decode_range(ws["!ref"] ?? "A1");
  for (let col = range.s.c; col <= range.e.c; col++) {
    const addr = XLSX.utils.encode_cell({ r: 0, c: col });
    if (!ws[addr]) continue;
    ws[addr].s = { font: { bold: true } };
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, basename.slice(0, 31)); // sheet name max 31 chars
  const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  triggerDownload(blob, `${basename}.xlsx`);
}
