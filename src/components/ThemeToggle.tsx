import React, { memo, useMemo } from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

const ThemeToggle: React.FC = memo(function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  const options = useMemo(() => [
    { value: 'light' as const, icon: Sun, label: '淺色' },
    { value: 'dark' as const, icon: Moon, label: '深色' },
    { value: 'system' as const, icon: Monitor, label: '系統' },
  ], []);

  return (
    <div className="gd-segment" role="group" aria-label="佈景主題">
      {options.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          onClick={() => setTheme(value)}
          className="gd-segment-item"
          data-active={theme === value}
          aria-pressed={theme === value}
          title={label}
        >
          <Icon size={14} />
          <span className="hidden lg:inline">{label}</span>
        </button>
      ))}
    </div>
  );
});

export default ThemeToggle;
