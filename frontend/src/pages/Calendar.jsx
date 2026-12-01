import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Flag, Plus } from 'lucide-react';
import { tasksApi } from '../lib/api';
import { useWorkspace } from '../context/WorkspaceContext';
import useAsync from '../hooks/useAsync';
import { isLead, isOverdue } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { Button, Card, PageHeader, Tabs, cx } from '../components/ui';
import { TaskRow } from '../components/TaskBits';

const dayKey = (d) => format(new Date(d), 'yyyy-MM-dd');
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const Calendar = () => {
  const { user } = useAuth();
  const { projects, refreshKey, openTask, newTask, setTaskStatus } = useWorkspace();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => new Date());
  const [scope, setScope] = useState('all');

  const { data: tasks } = useAsync(
    () => tasksApi.list({ assignedTo: scope === 'mine' ? 'me' : undefined }).then((r) => r.tasks),
    [refreshKey, scope],
  );

  const days = useMemo(
    () => eachDayOfInterval({ start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }) }),
    [month],
  );

  const byDay = useMemo(() => {
    const map = {};
    (tasks || []).forEach((t) => t.deadline && (map[dayKey(t.deadline)] ||= []).push(t));
    return map;
  }, [tasks]);

  const projectDeadlines = useMemo(() => {
    const map = {};
    // Project deadlines and milestones, as calendar markers
    const add = (date, entry) => date && (map[dayKey(date)] ||= []).push(entry);
    projects.forEach((p) => {
      add(p.deadline, { _id: `d-${p._id}`, projectId: p._id, title: p.title, color: p.color, label: 'deadline' });
      (p.milestones || []).forEach((m) =>
        add(m.dueDate, { _id: `m-${m._id}`, projectId: p._id, title: m.title, color: p.color, label: `milestone · ${p.title}`, done: m.done }),
      );
    });
    return map;
  }, [projects]);

  const selectedTasks = byDay[dayKey(selected)] || [];
  const selectedProjects = projectDeadlines[dayKey(selected)] || [];
  const undated = (tasks || []).filter((t) => !t.deadline && t.status !== 'done').length;

  return (
    <>
      <PageHeader
        title="Calendar"
        description={
          undated
            ? `${undated} open task${undated === 1 ? ' has' : 's have'} no due date and ${undated === 1 ? "isn't" : "aren't"} shown.`
            : 'Tasks, project deadlines and milestones at a glance.'
        }
        actions={
          isLead(user) && (
            <Tabs
              value={scope}
              onChange={setScope}
              tabs={[
                { value: 'all', label: 'All tasks' },
                { value: 'mine', label: 'Mine' },
              ]}
            />
          )
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="text-lg font-semibold text-slate-900">{format(month, 'MMMM yyyy')}</h2>
            <div className="flex items-center gap-1">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setMonth(startOfMonth(new Date()));
                  setSelected(new Date());
                }}
              >
                Today
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={() => setMonth((m) => subMonths(m, 1))} aria-label="Previous month">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={() => setMonth((m) => addMonths(m, 1))} aria-label="Next month">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50 text-center text-xs font-medium text-slate-500">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const items = byDay[dayKey(day)] || [];
              const deadlines = projectDeadlines[dayKey(day)] || [];
              const inMonth = isSameMonth(day, month);
              const isSel = isSameDay(day, selected);
              return (
                <button
                  key={day.toISOString()}
                  onClick={() => setSelected(day)}
                  onDoubleClick={() => isLead(user) && newTask({ deadline: day })}
                  className={cx(
                    'group relative flex min-h-[64px] flex-col items-stretch border-b border-r border-slate-100 p-1.5 text-left align-top transition sm:min-h-[110px]',
                    inMonth ? 'bg-white hover:bg-slate-50' : 'bg-slate-50/60 text-slate-400',
                    isSel && 'ring-2 ring-inset ring-indigo-500',
                  )}
                >
                  <span
                    className={cx(
                      'mb-1 flex h-6 w-6 items-center justify-center self-start rounded-full text-xs font-medium',
                      isToday(day) ? 'bg-indigo-600 text-white' : inMonth ? 'text-slate-700' : 'text-slate-400',
                    )}
                  >
                    {format(day, 'd')}
                  </span>
                  {deadlines.map((p) => (
                    <span
                      key={p._id}
                      className="mb-0.5 hidden items-center gap-1 truncate rounded px-1 text-[11px] font-semibold sm:flex"
                      style={{ color: p.color }}
                    >
                      <Flag className="h-3 w-3 shrink-0" /> <span className="truncate">{p.title}</span>
                    </span>
                  ))}
                  <div className="hidden space-y-0.5 sm:block">
                    {items.slice(0, 3).map((t) => (
                      <span
                        key={t._id}
                        className={cx(
                          'block truncate rounded px-1.5 py-0.5 text-[11px] font-medium',
                          t.status === 'done'
                            ? 'bg-slate-100 text-slate-400 line-through'
                            : isOverdue(t)
                              ? 'bg-rose-50 text-rose-700'
                              : 'text-slate-700',
                        )}
                        style={t.status !== 'done' && !isOverdue(t) ? { background: `${t.projectId?.color || '#6366f1'}1a` } : undefined}
                      >
                        {t.title}
                      </span>
                    ))}
                    {items.length > 3 && <span className="block px-1.5 text-[11px] text-slate-500">+{items.length - 3} more</span>}
                  </div>
                  {(items.length > 0 || deadlines.length > 0) && (
                    <span className="mt-auto flex gap-0.5 sm:hidden">
                      {items.slice(0, 4).map((t) => (
                        <span key={t._id} className="h-1.5 w-1.5 rounded-full" style={{ background: t.projectId?.color || '#6366f1' }} />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="h-fit">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <h3 className="font-semibold text-slate-900">{format(selected, 'EEEE')}</h3>
              <p className="text-sm text-slate-500">{format(selected, 'MMMM d, yyyy')}</p>
            </div>
            {isLead(user) && (
              <Button size="sm" variant="secondary" icon={Plus} onClick={() => newTask({ deadline: selected })}>
                Add
              </Button>
            )}
          </div>
          {selectedProjects.map((p) => (
            <Link
              key={p._id}
              to={`/projects/${p.projectId}`}
              className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5 text-sm hover:bg-slate-50"
            >
              <Flag className="h-4 w-4" style={{ color: p.color }} />
              <span className="font-medium text-slate-900">{p.title}</span>
              <span className="truncate text-slate-500">{p.done ? 'milestone done' : p.label}</span>
            </Link>
          ))}
          {selectedTasks.length === 0 && selectedProjects.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-500">
              Nothing due this day.
              <br />
              {isLead(user) && <span className="text-xs text-slate-400">Tip: double-click a day to add a task.</span>}
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {selectedTasks.map((t) => (
                <TaskRow key={t._id} task={t} onOpen={openTask} onStatus={setTaskStatus} />
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
};

export default Calendar;
