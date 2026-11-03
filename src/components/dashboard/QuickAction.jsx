import React from 'react';
import { Link } from 'react-router-dom';

export default function QuickAction({ to, icon: Icon, label, color }) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-3 rounded-xl px-4 py-4 text-white shadow-sm transition hover:opacity-95 ${color}`}
    >
      <Icon className="h-5 w-5" />
      <span className="text-sm font-medium">{label}</span>
    </Link>
  );
}