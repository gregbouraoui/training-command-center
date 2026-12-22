import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const TICK = { fontSize: 10, fill: "hsl(var(--muted-foreground))", fontFamily: "var(--font-mono)" };

function Tip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 shadow-2xl">
      <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="mt-1 flex items-center justify-between gap-5 text-[11px]">
          <span className="text-muted-foreground">{entry.dataKey === "planned" ? "Planned" : "Completed"}</span>
          <span className="font-mono tabular-nums text-foreground">{entry.value} mi</span>
        </p>
      ))}
    </div>
  );
}

export default function MileageChart({ weeks }) {
  const data = weeks.map((week) => ({
    label: `W${week.week_number}`,
    planned: Number(week.planned_miles) || 0,
    completed: Number(week.completed_miles) || 0,
  }));

  return (
    <div>
      <div className="mb-3 flex items-center gap-4">
        <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
          <span className="h-2 w-2 rounded-sm bg-chart-planned" aria-hidden="true" /> Planned
        </span>
        <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
          <span className="h-2 w-2 rounded-sm bg-primary" aria-hidden="true" /> Completed
        </span>
      </div>
      <div className="h-[228px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 2, bottom: 0, left: -20 }} barGap={3}>
            <CartesianGrid strokeDasharray="2 6" vertical={false} stroke="hsl(var(--border))" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={TICK} dy={6} interval={0} />
            <YAxis tickLine={false} axisLine={false} tick={TICK} width={42} />
            <Tooltip content={<Tip />} cursor={{ fill: "hsl(var(--accent))" }} />
            <Bar dataKey="planned" fill="hsl(var(--chart-planned))" radius={[3, 3, 0, 0]} maxBarSize={20} />
            <Bar dataKey="completed" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} maxBarSize={20} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}