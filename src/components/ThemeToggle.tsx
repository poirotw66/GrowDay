import React, { memo, useCallback, useMemo } from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

const ORDER = ['light', 'dark', 'system'] as const;

/**
 * One button that cycles light → dark → system, rather than a three-segment
 * control. The segmented version took as much room as the rest of the toolbar
 * combined for a setting that is changed once and then left alone.
 */
const ThemeToggle: React.FC = memo(function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  const current = useMemo(
    () =>
      ({
        light: { icon: Sun, label: '淺色' },
        dark: { icon: Moon, label: '深色' },
        system: { icon: Monitor, label: '跟隨系統' },
      })[theme],
    [theme],
  );

  const cycle = useCallback(() => {
    const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];
    setTheme(next);
  }, [theme, setTheme]);

  const Icon = current.icon;

  return (
    <button
      onClick={cycle}
      className="gd-icon-btn"
      title={`佈景主題：${current.label}（點擊切換）`}
      aria-label={`佈景主題：${current.label}，點擊切換`}
    >
      <Icon size={18} />
    </button>
  );
});

export default ThemeToggle;
