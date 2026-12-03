import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from './ui';
import { BarChart3 } from 'lucide-react';

const axisStyle = { fontSize: 11, fill: 'rgb(var(--c-ink-subtle))' };
const gridColor = 'rgb(var(--c-line))';

export function TrendLine({
  data,
  height = 220,
  color = 'rgb(var(--c-brand-500))',
  valueLabel = 'Average',
}: {
  data: { label: string; value: number | null }[];
  height?: number;
  color?: string;
  valueLabel?: string;
}) {
  const points = data.filter((entry) => entry.value !== null);
  if (points.length === 0) {
    return (
      <div style={{ height }} className="flex items-center justify-center">
        <EmptyState icon={BarChart3} title="No verified trend yet" description="Verified grades produce semester averages here." />
      </div>
    );
  }
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={{ stroke: gridColor }} />
          <YAxis domain={[60, 100]} tick={axisStyle} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{ borderRadius: 10, border: '1px solid rgb(var(--c-line))', fontSize: 12 }}
            formatter={(value) => [`${value}`, valueLabel]}
          />
          <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2.5} dot={{ r: 3, fill: color }} connectNulls />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DomainBarChart({
  data,
  height = 240,
}: {
  data: { name: string; percentage: number; color?: string }[];
  height?: number;
}) {
  if (data.length === 0) {
    return <EmptyState icon={BarChart3} title="No domain scores" description="Complete an assessment to see the competency distribution." />;
  }
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 8 }}>
          <CartesianGrid stroke={gridColor} strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" domain={[0, 100]} tick={axisStyle} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="name" width={116} tick={axisStyle} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid rgb(var(--c-line))', fontSize: 12 }} formatter={(value) => [`${value}%`, 'Score']} />
          <Bar dataKey="percentage" radius={[0, 5, 5, 0]} barSize={13}>
            {data.map((entry, index) => (
              <Cell key={`${entry.name}-${index}`} fill={entry.color ?? 'rgb(var(--c-brand-500))'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CompetencyRadar({
  data,
  height = 280,
}: {
  data: { domain: string; level: number; required?: number }[];
  height?: number;
}) {
  if (data.length === 0) {
    return <EmptyState icon={BarChart3} title="No competency profile" description="Assessment results appear here once submitted." />;
  }
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke={gridColor} />
          <PolarAngleAxis dataKey="domain" tick={{ fontSize: 10, fill: 'rgb(var(--c-ink-soft))' }} />
          <Radar name="Current level" dataKey="level" stroke="rgb(var(--c-teal-500))" fill="rgb(var(--c-teal-400))" fillOpacity={0.35} />
          {data.some((entry) => entry.required !== undefined) ? (
            <Radar name="Required level" dataKey="required" stroke="rgb(var(--c-brand-500))" fill="rgb(var(--c-brand-500))" fillOpacity={0.08} />
          ) : null}
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid rgb(var(--c-line))', fontSize: 12 }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ComparisonChart({
  data,
  height = 260,
}: {
  data: { name: string; score: number }[];
  height?: number;
}) {
  if (data.length === 0) {
    return <EmptyState icon={BarChart3} title="No comparisons yet" description="Validate a career to compare alignment across roles." />;
  }
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 44, left: -16 }}>
          <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ ...axisStyle, fontSize: 10 }}
            interval={0}
            angle={-32}
            textAnchor="end"
            height={64}
            tickLine={false}
            axisLine={{ stroke: gridColor }}
          />
          <YAxis domain={[0, 100]} tick={axisStyle} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid rgb(var(--c-line))', fontSize: 12 }} formatter={(value) => [`${value}%`, 'Alignment']} />
          <Bar dataKey="score" radius={[5, 5, 0, 0]} barSize={24}>
            {data.map((entry, index) => (
              <Cell key={`${entry.name}-${index}`} fill={index === 0 ? 'rgb(var(--c-teal-500))' : 'rgb(var(--c-brand-300))'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DevelopmentArea({
  data,
  height = 220,
}: {
  data: { label: string; completed: number; total: number }[];
  height?: number;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="developmentFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--c-teal-500))" stopOpacity={0.35} />
              <stop offset="100%" stopColor="rgb(var(--c-teal-500))" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={{ stroke: gridColor }} />
          <YAxis allowDecimals={false} tick={axisStyle} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid rgb(var(--c-line))', fontSize: 12 }} />
          <Area type="monotone" dataKey="completed" stroke="rgb(var(--c-teal-500))" strokeWidth={2.5} fill="url(#developmentFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
