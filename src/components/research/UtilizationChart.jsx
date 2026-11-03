import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';

export default function UtilizationChart({ data }) {
  if (!data.length) return <p className="py-6 text-center text-sm text-muted-foreground">No data to chart.</p>;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 10 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={60} />
        <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} unit="%" />
        <Tooltip formatter={(v) => `${v}%`} />
        <Bar dataKey="Utilization" radius={[4, 4, 0, 0]}>
          {data.map((d, i) => <Cell key={i} fill={d.Utilization >= 100 ? '#e11d48' : d.Utilization >= 75 ? '#f59e0b' : '#3b82f6'} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}