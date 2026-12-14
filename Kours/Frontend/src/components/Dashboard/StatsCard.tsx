import type { ReactNode } from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon?: ReactNode;
}

export default function StatsCard({ title, value, icon }: StatsCardProps) {
  return (
    <div className="relative bg-white p-6 rounded-3xl border border-slate-200/60 shadow-xs space-y-2">
      <p className="text-xs font-semibold text-slate-500">{title}</p>
      <div className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-4">
        <span>{value}</span>
        {icon && <div className="absolute top-4 right-4">{icon}</div>}
      </div>
    </div>
  );
}