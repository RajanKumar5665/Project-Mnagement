import { useState } from 'react';
import toast from 'react-hot-toast';
import { differenceInCalendarDays, isPast, isToday } from 'date-fns';
import { CalendarClock, Check, Flag, Pencil, TrendingDown, TrendingUp } from 'lucide-react';
import { projectsApi } from '../lib/api';
import { fmtDate, progressOf } from '../lib/constants';
import { Button, Card, cx } from './ui';

const pct = (start, end, d) => Math.min(100, Math.max(0, ((new Date(d) - start) / (end - start)) * 100));

// Days-left / overdue / starts-in label for the whole project
const countdown = (start, deadline, completed) => {
  if (completed) return { text: 'Completed', tone: 'text-emerald-700 bg-emerald-50' };
  if (!deadline) return null;
  const today = new Date();
  if (start && today < start) return { text: `Starts in ${differenceInCalendarDays(start, today)} days`, tone: 'text-slate-700 bg-slate-100' };
  const left = differenceInCalendarDays(deadline, today);
  if (left < 0) return { text: `${-left} days past deadline`, tone: 'text-rose-700 bg-rose-50' };
  if (left === 0) return { text: 'Due today', tone: 'text-amber-700 bg-amber-50' };
  return { text: `${left} day${left === 1 ? '' : 's'} left`, tone: left <= 7 ? 'text-amber-700 bg-amber-50' : 'text-indigo-700 bg-indigo-50' };
};

const ProjectTimeline = ({ project, canEdit, onEdit, onChanged }) => {
  const [saving, setSaving] = useState(null);
  const start = project.startDate ? new Date(project.startDate) : new Date(project.createdAt);
  const end = project.deadline ? new Date(project.deadline) : null;
  const milestones = [...(project.milestones || [])].sort((a, b) => (a.dueDate ? new Date(a.dueDate) : Infinity) - (b.dueDate ? new Date(b.dueDate) : Infinity));
  const completed = project.status === 'completed';
  const cd = countdown(start, end, completed);
  const next = milestones.find((m) => !m.done);

  // Compare how much time has passed with how much work is done
  const timeUsed = end ? Math.round(pct(start, end, new Date())) : null;
  const workDone = progressOf(project.taskStats);
  const onTrack = timeUsed === null || completed || workDone + 10 >= timeUsed;

  const toggle = async (m) => {
    setSaving(m._id);
    try {
      await projectsApi.update(project._id, {
        milestones: project.milestones.map((x) => ({ ...x, done: x._id === m._id ? !x.done : x.done })),
      });
      toast.success(m.done ? 'Milestone reopened' : `Milestone "${m.title}" completed`);
      onChanged();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(null);
    }
  };

  if (!end && milestones.length === 0) {
    return (
      <Card className="mb-6 flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center">
        <CalendarClock className="h-6 w-6 text-slate-400" />
        <div className="flex-1">
          <h2 className="font-semibold text-slate-900">Timeline</h2>
          <p className="text-sm text-slate-500">
            {canEdit ? 'Set a deadline and milestones so your team knows what is due and when.' : 'Your team leader has not set a timeline yet.'}
          </p>
        </div>
        {canEdit && (
          <Button variant="secondary" icon={CalendarClock} onClick={onEdit}>
            Set timeline
          </Button>
        )}
      </Card>
    );
  }

  return (
    <Card className="mb-6 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <CalendarClock className="h-5 w-5 text-slate-400" /> Timeline
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {fmtDate(start)} → {end ? fmtDate(end) : 'no deadline'}
            {end && ` · ${differenceInCalendarDays(end, start)} days`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {cd && <span className={cx('rounded-full px-2.5 py-1 text-xs font-semibold', cd.tone)}>{cd.text}</span>}
          {end && !completed && timeUsed > 0 && (
            <span
              className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', onTrack ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700')}
              title={`${timeUsed}% of the time used, ${workDone}% of tasks done`}
            >
              {onTrack ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
              {onTrack ? 'On track' : 'Behind schedule'}
            </span>
          )}
          {canEdit && (
            <Button size="sm" variant="ghost" icon={Pencil} onClick={onEdit}>
              Edit timeline
            </Button>
          )}
        </div>
      </div>

      {end && (
        <div className="mt-6 px-2">
          <div className="relative h-2 rounded-full bg-slate-100">
            <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${timeUsed}%`, background: `${project.color}55` }} />
            <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.min(workDone, 100)}%`, background: project.color }} />
            {milestones
              .filter((m) => m.dueDate)
              .map((m) => (
                <span
                  key={m._id}
                  title={`${m.title} · ${fmtDate(m.dueDate, 'MMM d')}${m.done ? ' · done' : ''}`}
                  className={cx(
                    'absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow',
                    m.done ? 'bg-emerald-500' : isPast(new Date(m.dueDate)) && !isToday(new Date(m.dueDate)) ? 'bg-rose-500' : 'bg-slate-400'
                  )}
                  style={{ left: `${pct(start, end, m.dueDate)}%` }}
                />
              ))}
            {timeUsed > 0 && timeUsed < 100 && (
              <span className="absolute -top-2 h-6 w-0.5 -translate-x-1/2 bg-slate-800" style={{ left: `${timeUsed}%` }}>
                <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold text-slate-700">Today</span>
              </span>
            )}
          </div>
          <div className="mt-2 flex justify-between text-xs text-slate-500">
            <span>Start</span>
            <span>
              Time used <b className="text-slate-700">{timeUsed}%</b> · Work done <b className="text-slate-700">{workDone}%</b>
            </span>
            <span>Deadline</span>
          </div>
        </div>
      )}

      {milestones.length > 0 && (
        <ul className="mt-5 divide-y divide-slate-100 rounded-lg border border-slate-200">
          {milestones.map((m) => {
            const late = !m.done && m.dueDate && isPast(new Date(m.dueDate)) && !isToday(new Date(m.dueDate));
            return (
              <li key={m._id} className={cx('flex items-center gap-3 px-4 py-2.5', next?._id === m._id && 'bg-indigo-50/40')}>
                {canEdit ? (
                  <button
                    onClick={() => toggle(m)}
                    disabled={saving === m._id}
                    aria-label={m.done ? 'Mark milestone as not done' : 'Mark milestone as done'}
                    className={cx(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition',
                      m.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 text-transparent hover:border-emerald-500 hover:text-emerald-500'
                    )}
                  >
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </button>
                ) : m.done ? (
                  <Check className="h-5 w-5 shrink-0 text-emerald-500" />
                ) : (
                  <Flag className="h-4 w-4 shrink-0 text-slate-400" />
                )}
                <span className={cx('min-w-0 flex-1 truncate text-sm', m.done ? 'text-slate-400 line-through' : 'font-medium text-slate-900')}>{m.title}</span>
                {next?._id === m._id && <span className="text-xs font-semibold text-indigo-600">Next</span>}
                <span className={cx('text-xs', m.done ? 'text-emerald-600' : late ? 'font-medium text-rose-600' : 'text-slate-500')}>
                  {m.done ? `Done ${fmtDate(m.doneAt, 'MMM d')}` : m.dueDate ? `${late ? 'Was due' : 'Due'} ${fmtDate(m.dueDate, 'MMM d')}` : 'No date'}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};

export default ProjectTimeline;
