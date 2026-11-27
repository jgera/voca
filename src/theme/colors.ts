import type { CompatibilityStatus } from '../types/voca';

export const COLORS = {
  bg: '#0B101B',
  surface: '#131B2E',
  surfaceAlt: '#1B2640',
  border: '#273554',
  text: '#F1F5F9',
  textMuted: '#94A3B8',
  accent: '#38BDF8',
  accentDark: '#0284C7',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
  purple: '#A78BFA',
  slate: '#64748B',
};

export function statusColor(status: CompatibilityStatus): string {
  switch (status) {
    case 'Passed':
      return COLORS.success;
    case 'Failed':
      return COLORS.danger;
    case 'Unsupported':
      return COLORS.purple;
    case 'Setup required':
      return COLORS.warning;
    case 'Inconclusive':
      return '#F97316';
    default:
      return COLORS.slate;
  }
}
