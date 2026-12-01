import { useState } from 'react';
import { Briefcase, Crown, Users, UserCog } from 'lucide-react';
import { Input, cx } from './ui';

export const LEAD_TITLES = [
  { value: 'Team Leader', icon: Users },
  { value: 'Pod Leader', icon: Crown },
  { value: 'Manager', icon: Briefcase },
  { value: 'Project Manager', icon: UserCog },
];

// Lets a team leader say what they are: Team Leader, Pod Leader, Manager... or type their own
const RoleTitlePicker = ({ value, onChange }) => {
  const preset = LEAD_TITLES.some((t) => t.value === value);
  const [custom, setCustom] = useState(!preset && !!value);
  return (
    <div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {LEAD_TITLES.map((t) => {
          const on = !custom && value === t.value;
          return (
            <button
              type="button"
              key={t.value}
              onClick={() => {
                setCustom(false);
                onChange(t.value);
              }}
              className={cx(
                'flex flex-col items-center gap-1.5 rounded-lg border px-2 py-3 text-xs font-medium transition',
                on ? 'border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500' : 'border-slate-200 text-slate-600 hover:border-slate-300'
              )}
            >
              <t.icon className="h-4 w-4" />
              {t.value}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setCustom(true);
            if (preset) onChange('');
          }}
          className={cx(
            'flex flex-col items-center justify-center gap-1.5 rounded-lg border px-2 py-3 text-xs font-medium transition',
            custom ? 'border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500' : 'border-slate-200 text-slate-600 hover:border-slate-300'
          )}
        >
          <span className="text-base leading-4">…</span>
          Other
        </button>
      </div>
      {custom && (
        <Input
          autoFocus
          className="mt-2"
          maxLength={40}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="e.g. Tech Lead, Scrum Master, Head of Design"
        />
      )}
    </div>
  );
};

export default RoleTitlePicker;
