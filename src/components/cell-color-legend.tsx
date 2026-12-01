import { CELL_COLOR_LEGEND } from "@/domain/cell-color"

export function CellColorLegend() {
  return (
    <ul className="grid gap-2">
      {CELL_COLOR_LEGEND.map((item) => (
        <li key={item.id} className="flex items-start gap-2 text-sm leading-5 text-ink/80">
          <span
            className="mt-1 size-3 shrink-0 rounded-full ring-1 ring-black/10"
            style={{ backgroundColor: item.fill }}
            aria-hidden
          />
          <span>
            <span className="font-semibold text-ink">{item.label}.</span> {item.hint}
          </span>
        </li>
      ))}
    </ul>
  )
}
