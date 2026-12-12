export type ExportCell = string | number | boolean | null | undefined

export interface ExportTable {
  title: string
  subtitle: string
  headers: string[]
  rows: ExportCell[][]
}

function escapeCsvCell(cell: ExportCell): string {
  if (cell === null || cell === undefined) return ""
  const str = String(cell)
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function buildCsvContent(table: ExportTable): string {
  const headerLine = table.headers.map(escapeCsvCell).join(",")
  const rowLines = table.rows.map((row) => row.map(escapeCsvCell).join(","))
  return [headerLine, ...rowLines].join("\r\n")
}

export function downloadCsvFile(filename: string, table: ExportTable): void {
  const csv = buildCsvContent(table)
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function escapeHtml(value: ExportCell): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export function openPrintablePdfReport(table: ExportTable): void {
  const popup = window.open("", "_blank", "width=1024,height=768")
  if (!popup) return

  const headHtml = table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")
  const rowsHtml =
    table.rows.length > 0
      ? table.rows
          .map(
            (r) =>
              `<tr>${r.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`,
          )
          .join("")
      : `<tr><td colspan="${table.headers.length}" style="text-align:center;color:#666;">No records for the selected period.</td></tr>`

  popup.document.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(table.title)} - ASM Food Product</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; margin: 28px; color: #111827; }
      h1 { font-size: 20px; margin: 0 0 4px; }
      p { font-size: 13px; color: #4b5563; margin: 0 0 18px; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; }
      th, td { border: 1px solid #d1d5db; padding: 8px 10px; text-align: left; }
      th { background: #f3f4f6; font-weight: 600; }
      tr:nth-child(even) td { background: #f9fafb; }
      @media print { body { margin: 12px; } }
    </style>
  </head>
  <body>
    <h1>ASM Food Product — ${escapeHtml(table.title)}</h1>
    <p>${escapeHtml(table.subtitle)} • Generated ${new Date().toLocaleString("en-IN")}</p>
    <table>
      <thead><tr>${headHtml}</tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <script>window.onload = function() { window.print(); };</script>
  </body>
</html>`)
  popup.document.close()
}
