import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { eachWeekOfInterval, endOfWeek, format, isWithinInterval, subWeeks } from 'date-fns';
import { AlertTriangle, BarChart3, CheckCircle2, FolderKanban, ListChecks } from 'lucide-react';
import { tasksApi } from '../lib/api';
import { useWorkspace } from '../context/WorkspaceContext';
import useAsync from '../hooks/useAsync';
import { PRIORITY, PRIORITY_ORDER, TASK_STATUS, TASK_STATUS_ORDER, isOverdue } from '../lib/constants';
import { Avatar, Card, EmptyState, PageHeader, PageLoader, ProgressBar, Select, StatCard } from '../components/ui';

// Chart series colors (validated for color-vision deficiency and contrast on white)
const SERIES = { pending: '#d97706', 'in-progress': '#1d4ed8', review: '#a855f7', done: '#059669' };
const SINGLE = '#4f46e5';
const AXIS = { fontSize: 12, fill: '#64748b' };

const ChartCard = ({ title, description, children, legend }) => (
  <Card className="p-5">
    <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {description && <p className="text-sm text-slate-500">{description}</p>}
      </div>
      {legend}
    </div>
    {children}
  </Card>
);

const StatusLegend = () => (
  <div className="flex flex-wrap gap-3 text-xs text-slate-600">
    {TASK_STATUS_ORDER.map((s) => (
      <span key={s} className="inline-flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES[s] }} />
        {TASK_STATUS[s].label}
      </span>
    ))}
  </div>
);

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((a, p) => a + (p.value || 0), 0);
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-pop">
      <p className="mb-1 font-semibold text-slate-900">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center justify-between gap-4 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm" style={{ background: p.color || p.fill }} />
            {p.name}
          </span>
          <span className="font-medium text-slate-900">{p.value}</span>
        </p>
      ))}
      {payload.length > 1 && <p className="mt-1 border-t border-slate-100 pt-1 text-right font-medium text-slate-900">Total {total}</p>}
    </div>
  );
};

const Analytics = () => {
  const { projects, refreshKey } = useWorkspace();
  const [projectId, setProjectId] = useState('');
  const { data: allTasks } = useAsync(() => tasksApi.list().then((r) => r.tasks), [refreshKey]);

  const tasks = useMemo(() => (allTasks || []).filter((t) => !projectId || t.projectId?._id === projectId), [allTasks, projectId]);

  const kpis = useMemo(() => {
    const done = tasks.filter((t) => t.status === 'done').length;
    return {
      total: tasks.length,
      done,
      rate: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
      overdue: tasks.filter(isOverdue).length,
      activeProjects: projects.filter((p) => p.status !== 'completed').length,
    };
  }, [tasks, projects]);

  const byProject = useMemo(
    () =>
      projects
        .filter((p) => !projectId || p._id === projectId)
        .map((p) => {
          const pt = tasks.filter((t) => t.projectId?._id === p._id);
          return {
            name: p.title.length > 22 ? `${p.title.slice(0, 21)}…` : p.title,
            pending: pt.filter((t) => t.status === 'pending').length,
            'in-progress': pt.filter((t) => t.status === 'in-progress').length,
            review: pt.filter((t) => t.status === 'review').length,
            done: pt.filter((t) => t.status === 'done').length,
            total: pt.length,
          };
        })
        .filter((p) => p.total > 0)
        .sort((a, b) => b.total - a.total)
        .slice(0, 10),
    [projects, tasks, projectId]
  );

  const weekly = useMemo(() => {
    const now = new Date();
    return eachWeekOfInterval({ start: subWeeks(now, 7), end: now }, { weekStartsOn: 1 }).map((start) => {
      const range = { start, end: endOfWeek(start, { weekStartsOn: 1 }) };
      return {
        week: format(start, 'MMM d'),
        Completed: tasks.filter((t) => t.status === 'done' && isWithinInterval(new Date(t.completedAt || t.updatedAt), range)).length,
      };
    });
  }, [tasks]);

  const priorities = useMemo(() => {
    const open = tasks.filter((t) => t.status !== 'done');
    return PRIORITY_ORDER.map((p) => ({ key: p, count: open.filter((t) => t.priority === p).length, total: open.length }));
  }, [tasks]);

  const workload = useMemo(() => {
    const map = new Map();
    tasks.forEach((t) => {
      if (!t.assignedTo) return;
      const row = map.get(t.assignedTo._id) || { user: t.assignedTo, pending: 0, 'in-progress': 0, review: 0, done: 0, overdue: 0, total: 0 };
      row[t.status] += 1;
      row.total += 1;
      if (isOverdue(t)) row.overdue += 1;
      map.set(t.assignedTo._id, row);
    });
    return [...map.values()].sort((a, b) => b.total - b.done - (a.total - a.done));
  }, [tasks]);

  if (!allTasks) return <PageLoader />;

  return (
    <>
      <PageHeader
        title="Analytics"
        description="How work is progressing across your projects."
        actions={
          <Select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-56">
            <option value="">All projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.title}
              </option>
            ))}
          </Select>
        }
      />

      {tasks.length === 0 ? (
        <Card>
          <EmptyState icon={BarChart3} title="No data yet" description="Charts appear once your projects have some tasks." />
        </Card>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={ListChecks} label="Total tasks" value={kpis.total} tone="indigo" />
            <StatCard icon={CheckCircle2} label="Completion rate" value={`${kpis.rate}%`} hint={`${kpis.done} done`} tone="emerald" />
            <StatCard icon={AlertTriangle} label="Overdue" value={kpis.overdue} tone="rose" />
            <StatCard icon={FolderKanban} label="Active projects" value={kpis.activeProjects} tone="blue" />
          </div>

          <div className="mb-6 grid gap-6 lg:grid-cols-2">
            <ChartCard title="Tasks by project" description="Split by status" legend={<StatusLegend />}>
              <ResponsiveContainer width="100%" height={Math.max(180, byProject.length * 44 + 40)}>
                <BarChart data={byProject} layout="vertical" margin={{ left: 0, right: 16, top: 4, bottom: 4 }} barCategoryGap={10}>
                  <CartesianGrid horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={130} tick={AXIS} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
                  {TASK_STATUS_ORDER.map((s, i) => (
                    <Bar
                      key={s}
                      dataKey={s}
                      name={TASK_STATUS[s].label}
                      stackId="a"
                      fill={SERIES[s]}
                      stroke="#fff"
                      strokeWidth={2}
                      maxBarSize={22}
                      isAnimationActive={false}
                      radius={i === TASK_STATUS_ORDER.length - 1 ? [0, 4, 4, 0] : 0}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Completed per week" description="Tasks marked done, last 8 weeks">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={weekly} margin={{ left: -20, right: 8, top: 16, bottom: 4 }}>
                  <CartesianGrid vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="week" tick={AXIS} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f1f5f9' }} />
                  <Bar dataKey="Completed" isAnimationActive={false} fill={SINGLE} radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <ChartCard title="Open tasks by priority">
              <div className="space-y-4">
                {priorities.map((p) => (
                  <div key={p.key}>
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span className="text-slate-700">{PRIORITY[p.key].label}</span>
                      <span className="font-medium text-slate-900">{p.count}</span>
                    </div>
                    <ProgressBar value={p.total ? (p.count / p.total) * 100 : 0} color={PRIORITY[p.key].color} />
                  </div>
                ))}
              </div>
            </ChartCard>

            <Card className="overflow-hidden lg:col-span-2">
              <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="font-semibold text-slate-900">Team workload</h2>
                <p className="text-sm text-slate-500">Tasks per person, busiest first</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-2.5 text-left font-medium">Person</th>
                      {TASK_STATUS_ORDER.map((s) => (
                        <th key={s} className="px-3 py-2.5 text-right font-medium">
                          {TASK_STATUS[s].label}
                        </th>
                      ))}
                      <th className="px-3 py-2.5 text-right font-medium">Overdue</th>
                      <th className="w-40 px-5 py-2.5 text-left font-medium">Completion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {workload.map((w) => (
                      <tr key={w.user._id}>
                        <td className="px-5 py-3">
                          <span className="flex items-center gap-2 font-medium text-slate-900">
                            <Avatar user={w.user} size="xs" />
                            {w.user.name}
                          </span>
                        </td>
                        {TASK_STATUS_ORDER.map((s) => (
                          <td key={s} className="px-3 py-3 text-right tabular-nums text-slate-700">
                            {w[s]}
                          </td>
                        ))}
                        <td className={`px-3 py-3 text-right tabular-nums ${w.overdue ? 'font-medium text-rose-600' : 'text-slate-400'}`}>{w.overdue}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <ProgressBar value={(w.done / w.total) * 100} color={SERIES.done} className="h-1.5" />
                            <span className="w-9 text-right text-xs tabular-nums text-slate-500">{Math.round((w.done / w.total) * 100)}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </>
      )}
    </>
  );
};

export default Analytics;
