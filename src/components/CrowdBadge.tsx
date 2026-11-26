import React from 'react';
import type { CrowdLevel } from '../types';
import { getCrowdBadgeStyles } from '../utils/calculations';

interface CrowdBadgeProps {
  level: CrowdLevel;
  size?: 'sm' | 'md';
}

export const CrowdBadge: React.FC<CrowdBadgeProps> = ({ level, size = 'sm' }) => {
  const styles = getCrowdBadgeStyles(level);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${styles.bg} ${styles.text} ${styles.border} ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm'
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${styles.dot}`} />
      {level}
    </span>
  );
};
