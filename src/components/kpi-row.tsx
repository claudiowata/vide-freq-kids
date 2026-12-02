export function KpiRow({
  members,
  visitors,
  attendance,
}: {
  members: number
  visitors: number
  attendance: number | null
}) {
  const items = [
    { label: "Membros", value: String(members) },
    { label: "Visitantes", value: String(visitors) },
    { label: "Presença média", value: attendance === null ? "—" : `${attendance}%` },
  ]
  return (
    <dl className="grid grid-cols-3 gap-2">
      {items.map((item) => (
        <div key={item.label} className="rounded-2xl bg-[#FFF8EE] px-2 py-3 text-center ring-1 ring-primary/10">
          <dt className="text-xs font-semibold uppercase tracking-wide text-ink/60">{item.label}</dt>
          <dd className="mt-1 font-serif text-2xl text-ink">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
