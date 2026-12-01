import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, CircleDot, ClipboardList, FolderPlus, Hourglass, Inbox, MessageSquareWarning, Play, Plus, UserPlus } from 'lucide-react';
import { activityApi, tasksApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import useAsync from '../hooks/useAsync';
import { canManageProject, fmtDate, fromNow, greeting, isLead, isOverdue, progressOf } from '../lib/constants';
import { Avatar, Button, Card, EmptyState, PageHeader, ProgressBar, Skeleton, StatCard, Tabs, cx } from '../components/ui';
import { ReviewNote, TaskRow } from '../components/TaskBits';

const byDue = (a, b) => (a.deadline ? new Date(a.deadline) : Infinity) - (b.deadline ? new Date(b.deadline) : Infinity);

const ActivityCard = ({ activity }) => (
  <Card>
    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
      <h2 className="font-semibold text-slate-900">Recent activity</h2>
      <Link to="/activity" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
        View all
      </Link>
    </div>
    {!activity?.length ? (
      <p className="px-4 py-8 text-center text-sm text-slate-500">No activity yet.</p>
    ) : (
      <ul className="space-y-4 p-4">
        {activity.map((a) => (
          <li key={a._id} className="flex gap-3">
            <Avatar user={a.userId} size="xs" className="mt-0.5" />
            <div className="min-w-0 text-sm">
              <p className="text-slate-700">
                <span className="font-medium text-slate-900">{a.userId?.name || 'Someone'}</span> {a.action}
              </p>
              <p className="text-xs text-slate-400">
                {a.projectId?.title} · {fromNow(a.createdAt)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    )}
  </Card>
);

const ProjectsCard = ({ projects }) => (
  <Card>
    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
      <h2 className="font-semibold text-slate-900">Projects</h2>
      <Link to="/projects" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
        View all
      </Link>
    </div>
    {projects.length === 0 ? (
      <p className="px-4 py-8 text-center text-sm text-slate-500">No projects yet.</p>
    ) : (
      <div className="divide-y divide-slate-100">
        {projects.slice(0, 5).map((p) => (
          <Link key={p._id} to={`/projects/${p._id}`} className="block px-4 py-3 transition hover:bg-slate-50">
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-slate-900">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
                <span className="truncate">{p.title}</span>
              </span>
              <span className="text-xs text-slate-500">{progressOf(p.taskStats)}%</span>
            </div>
            <ProgressBar value={progressOf(p.taskStats)} color={p.color} className="mt-2 h-1.5" />
          </Link>
        ))}
      </div>
    )}
  </Card>
);

// ---------------- Team leader / manager ----------------

const LeadSteps = ({ projects, hasMembers, hasTasks }) => {
  const { newProject, newTask } = useWorkspace();
  const first = projects[0];
  const steps = [
    { done: projects.length > 0, title: 'Create a project', action: <Button size="sm" icon={FolderPlus} onClick={newProject}>New project</Button> },
    {
      done: hasMembers,
      title: 'Add team members',
      action: first && (
        <Link to={`/projects/${first._id}?setup=1`}>
          <Button size="sm" icon={UserPlus}>
            Add members
          </Button>
        </Link>
      ),
    },
    { done: hasTasks, title: 'Assign tasks', action: <Button size="sm" icon={ClipboardList} onClick={() => newTask()}>Assign a task</Button> },
  ];
  const current = steps.findIndex((s) => !s.done);
  if (current === -1) return null;
  return (
    <Card className="mb-6 p-6">
      <h2 className="font-semibold text-slate-900">Get your team started</h2>
      <p className="mt-1 text-sm text-slate-500">Three steps. Then your members work on their tasks and send them to you for review.</p>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {steps.map((s, i) => (
          <div
            key={s.title}
            className={cx(
              'rounded-xl border p-4',
              s.done ? 'border-emerald-200 bg-emerald-50/50' : i === current ? 'border-indigo-300 bg-indigo-50/40 ring-1 ring-indigo-200' : 'border-slate-200 opacity-60'
            )}
          >
            <div className="flex items-center gap-2">
              {s.done ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              ) : (
                <span className={cx('flex h-5 w-5 items-center justify-center rounded-full text-xs font-semibold', i === current ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600')}>
                  {i + 1}
                </span>
              )}
              <p className={cx('text-sm font-medium', s.done ? 'text-emerald-800' : 'text-slate-900')}>{s.title}</p>
            </div>
            {i === current && s.action && <div className="mt-3 pl-7">{s.action}</div>}
          </div>
        ))}
      </div>
    </Card>
  );
};

const LeadDashboard = () => {
  const { user } = useAuth();
  const { projects, refreshKey, openTask, setTaskStatus, newTask, newProject } = useWorkspace();
  const [tab, setTab] = useState('open');
  const { data: tasks, loading } = useAsync(() => tasksApi.list().then((r) => r.tasks), [refreshKey]);
  const { data: activity } = useAsync(() => activityApi.recent(8).then((r) => r.logs), [refreshKey]);

  const myProjects = useMemo(() => projects.filter((p) => canManageProject(p, user)), [projects, user]);
  const hasMembers = myProjects.some((p) => p.members.length > 0);
  const all = useMemo(() => tasks || [], [tasks]);
  const review = all.filter((t) => t.status === 'review');
  const lists = {
    open: all.filter((t) => t.status === 'pending' || t.status === 'in-progress').sort(byDue),
    overdue: all.filter(isOverdue).sort(byDue),
    done: all.filter((t) => t.status === 'done').sort((a, b) => new Date(b.completedAt || b.updatedAt) - new Date(a.completedAt || a.updatedAt)),
  };

  // Team members and how much open work each has
  const teamLoad = useMemo(() => {
    const map = new Map();
    myProjects.forEach((p) => p.members.forEach((m) => map.set(m._id, { user: m, open: 0, review: 0 })));
    all.forEach((t) => {
      const row = map.get(t.assignedTo?._id);
      if (!row) return;
      if (t.status === 'review') row.review += 1;
      else if (t.status !== 'done') row.open += 1;
    });
    return [...map.values()].sort((a, b) => b.open - a.open);
  }, [myProjects, all]);

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user.name.split(' ')[0]}`}
        description={`${fmtDate(new Date(), 'EEEE, MMMM d')} · ${review.length ? `${review.length} task${review.length === 1 ? '' : 's'} waiting for your review` : 'Nothing waiting for review'}`}
        actions={
          <>
            <Button variant="secondary" icon={FolderPlus} onClick={newProject}>
              New project
            </Button>
            <Button icon={Plus} onClick={() => newTask()}>
              Assign task
            </Button>
          </>
        }
      />

      {!loading && <LeadSteps projects={myProjects} hasMembers={hasMembers} hasTasks={all.length > 0} />}

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={CircleDot} label="Open team tasks" value={lists.open.length} tone="indigo" />
        <StatCard icon={Hourglass} label="Needs your review" value={review.length} tone="blue" />
        <StatCard icon={AlertTriangle} label="Overdue" value={lists.overdue.length} tone="rose" />
        <StatCard icon={CheckCircle2} label="Approved" value={lists.done.length} tone="emerald" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className={cx(review.length > 0 && 'border-violet-200')}>
            <div className={cx('flex items-center gap-2 border-b px-4 py-3', review.length ? 'border-violet-100 bg-violet-50/60' : 'border-slate-100')}>
              <Hourglass className="h-4 w-4 text-violet-600" />
              <h2 className="font-semibold text-slate-900">Needs your review</h2>
            </div>
            {review.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-slate-500">When a member submits a task, it shows up here for you to approve.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {review.map((t) => (
                  <TaskRow key={t._id} task={t} onOpen={openTask} onStatus={setTaskStatus} />
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
              <h2 className="font-semibold text-slate-900">Team tasks</h2>
              <Tabs
                value={tab}
                onChange={setTab}
                tabs={[
                  { value: 'open', label: 'In progress', count: lists.open.length },
                  { value: 'overdue', label: 'Overdue', count: lists.overdue.length },
                  { value: 'done', label: 'Approved', count: lists.done.length },
                ]}
              />
            </div>
            {loading && !tasks ? (
              <div className="space-y-3 p-4">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : lists[tab].length === 0 ? (
              <EmptyState icon={CheckCircle2} title={tab === 'overdue' ? 'Nothing overdue' : tab === 'done' ? 'Nothing approved yet' : 'No open tasks'} />
            ) : (
              <div className="divide-y divide-slate-100">
                {lists[tab].slice(0, 8).map((t) => (
                  <TaskRow key={t._id} task={t} onOpen={openTask} onStatus={setTaskStatus} />
                ))}
              </div>
            )}
            {lists[tab].length > 8 && (
              <Link to="/tasks" className="block border-t border-slate-100 py-3 text-center text-sm font-medium text-indigo-600 hover:bg-slate-50">
                View all {lists[tab].length}
              </Link>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <ProjectsCard projects={projects} />
          <Card>
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h2 className="font-semibold text-slate-900">My team</h2>
              <Link to="/members" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
                Manage
              </Link>
            </div>
            {teamLoad.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500">Add members from a project page.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {teamLoad.map((r) => (
                  <li key={r.user._id} className="flex items-center gap-3 px-4 py-2.5">
                    <Avatar user={r.user} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{r.user.name}</span>
                    <span className="text-xs text-slate-500">
                      {r.open} open{r.review ? ` · ${r.review} to review` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <ActivityCard activity={activity} />
        </div>
      </div>
    </>
  );
};

// ---------------- Team member ----------------

const SECTIONS = [
  { status: 'pending', title: 'To do', icon: Inbox, empty: 'No new tasks.' },
  { status: 'in-progress', title: 'In progress', icon: Play, empty: 'Click Start on a task to begin.' },
  { status: 'review', title: 'Waiting for review', icon: Hourglass, empty: 'Submitted tasks wait here for your team leader.' },
  { status: 'done', title: 'Approved', icon: CheckCircle2, empty: 'Approved tasks show up here.' },
];

const MemberDashboard = () => {
  const { user } = useAuth();
  const { projects, refreshKey, openTask, setTaskStatus } = useWorkspace();
  const { data: tasks, loading } = useAsync(() => tasksApi.list().then((r) => r.tasks), [refreshKey]);
  const { data: activity } = useAsync(() => activityApi.recent(8).then((r) => r.logs), [refreshKey]);

  const mine = useMemo(() => [...(tasks || [])].sort(byDue), [tasks]);
  const by = (s) => mine.filter((t) => t.status === s);
  const changes = mine.filter((t) => t.reviewNote && t.status === 'in-progress');
  const todo = mine.filter((t) => t.status === 'pending' || t.status === 'in-progress').length;

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user.name.split(' ')[0]}`}
        description={`${fmtDate(new Date(), 'EEEE, MMMM d')} · ${todo ? `You have ${todo} task${todo === 1 ? '' : 's'} to work on` : "You're all caught up"}`}
      />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Inbox} label="To do" value={by('pending').length} tone="indigo" />
        <StatCard icon={Play} label="In progress" value={by('in-progress').length} tone="blue" />
        <StatCard icon={Hourglass} label="Waiting for review" value={by('review').length} tone="amber" />
        <StatCard icon={CheckCircle2} label="Approved" value={by('done').length} tone="emerald" />
      </div>

      {changes.length > 0 && (
        <Card className="mb-6 border-amber-200">
          <div className="flex items-center gap-2 border-b border-amber-100 bg-amber-50/70 px-4 py-3">
            <MessageSquareWarning className="h-4 w-4 text-amber-600" />
            <h2 className="font-semibold text-amber-900">Your team leader asked for changes</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {changes.map((t) => (
              <div key={t._id}>
                <TaskRow task={t} onOpen={openTask} onStatus={setTaskStatus} />
                <ReviewNote task={t} className="mx-4 mb-3" />
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {loading && !tasks ? (
            <Card className="space-y-3 p-4">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </Card>
          ) : mine.length === 0 ? (
            <Card>
              <EmptyState icon={ClipboardList} title="No tasks yet" description="When your team leader assigns you work, it will appear here." />
            </Card>
          ) : (
            SECTIONS.map((sec) => {
              const list = by(sec.status).filter((t) => !(sec.status === 'in-progress' && t.reviewNote));
              if (sec.status === 'done' && list.length === 0) return null;
              return (
                <Card key={sec.status}>
                  <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
                    <sec.icon className="h-4 w-4 text-slate-400" />
                    <h2 className="font-semibold text-slate-900">{sec.title}</h2>
                    <span className="text-sm text-slate-400">{list.length}</span>
                  </div>
                  {list.length === 0 ? (
                    <p className="px-4 py-5 text-sm text-slate-400">{sec.empty}</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {(sec.status === 'done' ? list.slice(0, 5) : list).map((t) => (
                        <TaskRow key={t._id} task={t} onOpen={openTask} onStatus={setTaskStatus} />
                      ))}
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
        <div className="space-y-6">
          <ProjectsCard projects={projects} />
          <ActivityCard activity={activity} />
        </div>
      </div>
    </>
  );
};

const Dashboard = () => {
  const { user } = useAuth();
  return isLead(user) ? <LeadDashboard /> : <MemberDashboard />;
};

export default Dashboard;
