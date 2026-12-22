import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const TICK = { fontSize: 10, fill: "hsl(var(--muted-foreground))", fontFamily: "var(--font-mono)" };

function Tip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 shadow-2xl">
      <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="mt-1 flex items-center justify-between gap-5 text-[11px]">
          <span className="text-muted-foreground">{entry.dataKey === "planned" ? "Long run" : "Logged"}</span>
          <span className="font-mono tabular-nums text-foreground">{entry.value} mi</span>
        </p>
      ))}
    </div>
  );
}

export default function LongRunChart({ runs }) {
  const data = runs.map((run) => ({
    label: `W${run.week_number}`,
    planned: Number(run.planned_miles) || 0,
    completed: run.completed_miles === null || run.completed_miles === undefined ? null : Number(run.completed_miles),
  }));

  return (
    <div className="h-[228px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 6, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="longRunFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.32} />
              <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 6" vertical={false} stroke="hsl(var(--border))" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={TICK} dy={6} interval={0} />
          <YAxis tickLine={false} axisLine={false} tick={TICK} width={42} />
          <Tooltip content={<Tip />} cursor={{ stroke: "hsl(var(--border))" }} />
          <Area
            type="monotone"
            dataKey="planned"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            fill="url(#longRunFill)"
            dot={{ r: 2.5, fill: "hsl(var(--primary))", strokeWidth: 0 }}
            activeDot={{ r: 4, strokeWidth: 0 }}
          />
          <Line
            type="monotone"
            dataKey="completed"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={{ r: 3, fill: "hsl(var(--primary))", strokeWidth: 0 }}
            connectNulls={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}