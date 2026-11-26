import React from 'react';
import { Leaf } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-center sm:flex-row sm:text-left">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#15803D]">
            <Leaf className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#0F172A]">LPU Mess Connect</p>
            <p className="text-xs text-slate-500">Beat the Mess Rush. Eat Smart.</p>
          </div>
        </div>
        <p className="max-w-xl text-xs text-slate-600">
          Academic prototype for INT335 Design Thinking. Demo data is simulated and not connected to
          official LPU systems.
        </p>
      </div>
    </footer>
  );
};
