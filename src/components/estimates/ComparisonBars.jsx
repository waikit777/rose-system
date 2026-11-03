import React from 'react';

export default function ComparisonBars({ low, base, high, capacity }) {
  const maxVal = Math.max(low || 0, base || 0, high || 0, capacity || 0, 1);

  const Bar = ({ label, value, tone, isLimit }) => {
    const w = value == null ? 0 : Math.max(4, Math.min(100, (value / maxVal) * 100));
    return (
      <div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">{label}</span>
          <span className="font-medium">{value == null ? '—' : value}</span>
        </div>
        <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
          {isLimit ? (
            <div className="h-2 rounded-full border-2 border-dashed border-slate-400" style={{ width: `${w}%` }} />
          ) : (
            <div className={`h-2 rounded-full ${tone}`} style={{ width: `${w}%` }} />
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-2.5">
      <Bar label="Low estimate" value={low} tone="bg-blue-200" />
      <Bar label="Base estimate" value={base} tone="bg-blue-500" />
      <Bar label="High estimate" value={high} tone="bg-blue-800" />
      <Bar label="Service capacity" value={capacity} isLimit />
    </div>
  );
}