import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDownUp, CheckSquare, Hourglass, Plus, Search, Send, X } from 'lucide-react';
import { tasksApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import useAsync from '../hooks/useAsync';
import { PRIORITY, PRIORITY_ORDER, TASK_STATUS, TASK_STATUS_ORDER, isLead, isOverdue } from '../lib/constants';
import { Avatar, Button, Card, EmptyState, Input, PageHeader, Select, Skeleton, Tabs, cx } from '../components/ui';
import { DoneToggle, DueDate, PriorityBadge, ProjectDot, StatusBadge, StatusSelect, TaskActions } from '../components/TaskBits';

const SORTS = {
  due: { label: 'Due date', fn: (a, b) => (a.deadline ? new Date(a.deadline) : Infinity) - (b.deadline ? new Date(b.deadline) : Infinity) },
  priority: { label: 'Priority', fn: (a, b) => PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority) },
  newest: { label: 'Newest', fn: (a, b) => new Date(b.createdAt) - new Date(a.createdAt) },
  title: { label: 'Title', fn: (a, b) => a.title.localeCompare(b.title) },
};

const Tasks = () => {
  const { user } = useAuth();
  const lead = isLead(user);
  const { projects, people, refreshKey, openTask, newTask, setTaskStatus } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const f = {
    q: params.get('q') || '',
    project: params.get('project') || '',
    status: params.get('status') || '',
    priority: params.get('priority') || '',
    assignee: params.get('assignee') || '',
    sort: params.get('sort') || 'due',
    // Members only ever see their own tasks
    view: lead ? params.get('view') || 'all' : 'mine',
  };
  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const activeFilters = ['q', 'project', 'status', 'priority', 'assignee'].filter((k) => f[k]).length;

  const { data: tasks, loading } = useAsync(() => tasksApi.list().then((r) => r.tasks), [refreshKey]);

  // "Assigned by me" = tasks I created for someone else
  const inView = useMemo(() => {
    const all = tasks || [];
    if (f.view === 'mine') return all.filter((t) => t.assignedTo?._id === user._id);
    if (f.view === 'review') return all.filter((t) => t.status === 'review');
    if (f.view === 'by-me') return all.filter((t) => t.createdBy?._id === user._id && t.assignedTo?._id !== user._id);
    return all;
  }, [tasks, f.view, user._id]);

  const visible = useMemo(() => {
    const q = f.q.toLowerCase();
    return inView
      .filter((t) => !q || `${t.title} ${t.description}`.toLowerCase().includes(q))
      .filter((t) => !f.project || t.projectId?._id === f.project)
      .filter((t) => !f.status || (f.status === 'overdue' ? isOverdue(t) : t.status === f.status))
      .filter((t) => !f.priority || t.priority === f.priority)
      .filter((t) => f.view === 'mine' || !f.assignee || t.assignedTo?._id === (f.assignee === 'me' ? user._id : f.assignee))
      .sort(SORTS[f.sort]?.fn || SORTS.due.fn);
  }, [inView, f.view, f.q, f.project, f.status, f.priority, f.assignee, f.sort, user._id]);

  const byMeOpen = f.view === 'by-me' ? inView.filter((t) => t.status !== 'done').length : 0;
  const counts = useMemo(() => {
    const all = tasks || [];
    return {
      all: all.length,
      review: all.filter((t) => t.status === 'review').length,
      byMe: all.filter((t) => t.createdBy?._id === user._id && t.assignedTo?._id !== user._id && t.status !== 'done').length,
    };
  }, [tasks, user._id]);

  return (
    <>
      <PageHeader
        title={lead ? 'Tasks' : 'My tasks'}
        description={
          !tasks
            ? 'Loading…'
            : f.view === 'by-me'
              ? `Work you've handed out: ${byMeOpen} still open, ${inView.length - byMeOpen} approved`
              : f.view === 'review'
                ? 'Tasks your members submitted. Open one to approve it or ask for changes.'
                : `${visible.length} of ${inView.length} tasks`
        }
        actions={
          lead && (
            <Button icon={Plus} onClick={() => newTask({ projectId: f.project })}>
              Assign task
            </Button>
          )
        }
      />

      {lead && (
        <div className="mb-4 overflow-x-auto">
          <Tabs
            value={f.view}
            onChange={(v) => {
              const next = new URLSearchParams(params);
              next.set('view', v);
              next.delete('assignee');
              setParams(next, { replace: true });
            }}
            tabs={[
              { value: 'all', label: 'All tasks', icon: CheckSquare, count: counts.all },
              { value: 'review', label: 'Needs review', icon: Hourglass, count: counts.review },
              { value: 'by-me', label: 'Assigned by me', icon: Send, count: counts.byMe },
            ]}
          />
        </div>
      )}

      <Card className="mb-4 p-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={f.q} onChange={(e) => setFilter('q', e.target.value)} placeholder="Search tasks…" className="pl-9" />
          </div>
          <Select value={f.project} onChange={(e) => setFilter('project', e.target.value)}>
            <option value="">All projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.title}
              </option>
            ))}
          </Select>
          <Select value={f.status} onChange={(e) => setFilter('status', e.target.value)}>
            <option value="">Any status</option>
            {TASK_STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {TASK_STATUS[s].label}
              </option>
            ))}
            <option value="overdue">Overdue</option>
          </Select>
          <Select value={f.priority} onChange={(e) => setFilter('priority', e.target.value)}>
            <option value="">Any priority</option>
            {PRIORITY_ORDER.map((p) => (
              <option key={p} value={p}>
                {PRIORITY[p].label}
              </option>
            ))}
          </Select>
          <Select value={f.view === 'mine' ? '' : f.assignee} onChange={(e) => setFilter('assignee', e.target.value)} disabled={!lead}>
            <option value="">Anyone</option>
            <option value="me">Assigned to me</option>
            {people
              .filter((p) => p._id !== user._id)
              .map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
          </Select>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <ArrowDownUp className="h-4 w-4" />
            Sort by
            <select
              value={f.sort}
              onChange={(e) => setFilter('sort', e.target.value)}
              className="rounded-md border-0 bg-transparent py-0 pl-1 pr-7 text-sm font-medium text-slate-700 focus:ring-2 focus:ring-indigo-500"
            >
              {Object.entries(SORTS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          {activeFilters > 0 && (
            <Button
              variant="ghost"
              size="sm"
              icon={X}
              onClick={() => setParams({ view: f.view, ...(f.sort !== 'due' ? { sort: f.sort } : {}) }, { replace: true })}
            >
              Clear filters
            </Button>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden">
        {loading && !tasks ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-11" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title={
              f.view === 'by-me' && !inView.length
                ? "You haven't assigned any tasks yet"
                : f.view === 'mine' && !inView.length
                  ? 'Nothing assigned to you'
                  : inView.length
                    ? 'No tasks match your filters'
                    : 'No tasks yet'
            }
            description={
              f.view === 'by-me' && !inView.length
                ? 'Create a task and assign it to a teammate. You can follow its progress here until it is done.'
                : inView.length
                  ? 'Try changing or clearing the filters.'
                  : 'Create a task to start tracking work.'
            }
            action={
              !tasks?.length && (
                <Button icon={Plus} onClick={() => newTask()}>
                  New task
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-3 pl-4 pr-2 font-medium">Task</th>
                  <th className="hidden px-3 py-3 font-medium md:table-cell">Project</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="hidden px-3 py-3 font-medium sm:table-cell">Priority</th>
                  <th className="hidden px-3 py-3 font-medium lg:table-cell">Due</th>
                  <th className="py-3 pl-3 pr-4 font-medium">Assignee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((t) => (
                  <tr key={t._id} onClick={() => openTask(t._id)} className="cursor-pointer transition hover:bg-slate-50">
                    <td className="max-w-[320px] py-3 pl-4 pr-2">
                      <div className="flex items-center gap-3">
                        {lead ? (
                          <DoneToggle done={t.status === 'done'} onToggle={() => setTaskStatus(t, t.status === 'done' ? 'pending' : 'done')} />
                        ) : (
                          <span className={cx('h-2.5 w-2.5 shrink-0 rounded-full', TASK_STATUS[t.status]?.dot)} />
                        )}
                        <div className="min-w-0">
                          <p className={cx('truncate font-medium', t.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-900')}>
                            {t.title}
                          </p>
                          <DueDate task={t} className="lg:hidden" />
                        </div>
                      </div>
                    </td>
                    <td className="hidden max-w-[180px] px-3 py-3 md:table-cell">
                      <ProjectDot project={t.projectId} />
                    </td>
                    <td className="px-3 py-3">
                      {t.status === 'review' && lead ? (
                        <TaskActions task={t} />
                      ) : lead ? (
                        <StatusSelect value={t.status} onChange={(s) => setTaskStatus(t, s)} />
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={t.status} />
                          {(t.status === 'pending' || t.status === 'in-progress') && <TaskActions task={t} />}
                        </div>
                      )}
                    </td>
                    <td className="hidden px-3 py-3 sm:table-cell">
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td className="hidden px-3 py-3 lg:table-cell">
                      {t.deadline ? <DueDate task={t} /> : <span className="text-xs text-slate-400">—</span>}
                    </td>
                    <td className="py-3 pl-3 pr-4">
                      <div className="flex items-center gap-2">
                        <Avatar user={t.assignedTo} size="xs" />
                        <span className="hidden truncate text-slate-700 xl:inline">
                          {t.assignedTo?._id === user._id ? 'You' : t.assignedTo?.name}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
};

export default Tasks;
