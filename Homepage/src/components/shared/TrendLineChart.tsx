import { useId, useState } from "react"
import { formatDisplayDate } from "@/lib/calculations"

export interface LineChartPoint {
  date: string
  value: number
  label?: string
}

interface TrendLineChartProps {
  points: LineChartPoint[]
  valueFormatter: (value: number) => string
  yAxisLabel?: string
  strokeColor?: string
  emptyMessage?: string
}

export function TrendLineChart({
  points,
  valueFormatter,
  yAxisLabel,
  strokeColor = "#047857",
  emptyMessage = "No records found for the selected period.",
}: TrendLineChartProps) {
  const gradientId = useId().replace(/:/g, "")
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  if (points.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-lg border border-dashed bg-muted/20 p-6 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    )
  }

  const width = 760
  const height = 270
  const padLeft = 72
  const padRight = 24
  const padTop = 24
  const padBottom = 46
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  const values = points.map((p) => p.value)
  const rawMin = Math.min(...values)
  const rawMax = Math.max(...values)
  const span = rawMax - rawMin
  const minVal = span === 0 ? Math.max(0, rawMin * 0.85) : Math.max(0, rawMin - span * 0.12)
  const maxVal = span === 0 ? (rawMax === 0 ? 10 : rawMax * 1.15) : rawMax + span * 0.12
  const yRange = maxVal - minVal || 1

  const coords = points.map((pt, i) => {
    const x =
      points.length === 1
        ? padLeft + plotW / 2
        : padLeft + (i / (points.length - 1)) * plotW
    const y = padTop + plotH - ((pt.value - minVal) / yRange) * plotH
    return { x, y, pt }
  })

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ")

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : ""

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
    const val = minVal + ratio * yRange
    const y = padTop + plotH - ratio * plotH
    return { val, y }
  })

  const maxLabels = 6
  const step = Math.max(1, Math.ceil(coords.length / maxLabels))

  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null

  return (
    <div className="relative w-full">
      {yAxisLabel && (
        <div className="mb-1 text-xs font-medium text-muted-foreground">{yAxisLabel}</div>
      )}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto min-w-[460px] w-full select-none"
          role="img"
          aria-label={yAxisLabel ?? "Trend line chart"}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y Labels */}
          {yTicks.map((t, i) => (
            <g key={i}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={t.y}
                y2={t.y}
                stroke="currentColor"
                strokeOpacity="0.1"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={t.y + 4}
                textAnchor="end"
                fontSize="11"
                fill="currentColor"
                fillOpacity="0.6"
              >
                {valueFormatter(t.val)}
              </text>
            </g>
          ))}

          {/* Axes */}
          <line
            x1={padLeft}
            x2={width - padRight}
            y1={padTop + plotH}
            y2={padTop + plotH}
            stroke="currentColor"
            strokeOpacity="0.2"
          />

          {/* Area fill */}
          {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

          {/* Line */}
          {coords.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* X-axis labels */}
          {coords.map((c, idx) => {
            const isLast = idx === coords.length - 1
            if (idx % step !== 0 && !isLast) return null
            return (
              <text
                key={`x-${idx}`}
                x={c.x}
                y={padTop + plotH + 20}
                textAnchor="middle"
                fontSize="11"
                fill="currentColor"
                fillOpacity="0.65"
              >
                {formatDisplayDate(c.pt.date)}
              </text>
            )
          })}

          {/* Data Points */}
          {coords.map((c, idx) => {
            const isHovered = hoveredIdx === idx
            return (
              <g
                key={`pt-${idx}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <circle cx={c.x} cy={c.y} r={14} fill="transparent" />
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isHovered ? 6 : 4.2}
                  fill="#ffffff"
                  stroke={strokeColor}
                  strokeWidth={isHovered ? 3 : 2.5}
                />
                <title>
                  {formatDisplayDate(c.pt.date)}: {valueFormatter(c.pt.value)}
                  {c.pt.label ? ` (${c.pt.label})` : ""}
                </title>
              </g>
            )
          })}

          {/* Hover Tooltip */}
          {activePoint && (
            <g
              transform={`translate(${Math.min(
                Math.max(activePoint.x - 75, padLeft),
                width - padRight - 155,
              )}, ${Math.max(activePoint.y - 48, 4)})`}
              pointerEvents="none"
            >
              <rect
                width="155"
                height="38"
                rx="6"
                fill="#111827"
                fillOpacity="0.92"
              />
              <text x="10" y="15" fontSize="10.5" fill="#d1d5db">
                {formatDisplayDate(activePoint.pt.date)}
              </text>
              <text x="10" y="30" fontSize="12" fontWeight="600" fill="#ffffff">
                {valueFormatter(activePoint.pt.value)}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  )
}
