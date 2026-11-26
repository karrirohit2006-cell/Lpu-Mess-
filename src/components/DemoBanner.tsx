import React from 'react';
import { FlaskConical } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabaseClient';

export const DemoBanner: React.FC = () => {
  return (
    <div className="border-b border-emerald-200 bg-emerald-50/90 px-4 py-2 text-xs text-emerald-900">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-medium">
          <FlaskConical className="h-3.5 w-3.5 text-[#15803D]" />
          <span>DEMO DATA — Simulated for academic prototype</span>
          <span className="hidden text-emerald-700 sm:inline">
            • Not connected to official LPU systems
          </span>
        </div>
        <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#14532D] ring-1 ring-emerald-200">
          {isSupabaseConfigured ? 'Supabase Connected' : 'Local Demo Persistence'}
        </span>
      </div>
    </div>
  );
};
