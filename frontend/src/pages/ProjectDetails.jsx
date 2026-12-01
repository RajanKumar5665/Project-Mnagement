import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Activity, ArrowLeft, CalendarDays, CheckCircle2, ClipboardList, Columns3, List, Pencil, Plus, Trash2, UserPlus, X } from 'lucide-react';
import { activityApi, projectsApi, tasksApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import useAsync from '../hooks/useAsync';
import { canDeleteProject, canManageProject, fmtDate, fromNow, progressOf, TASK_STATUS, TASK_STATUS_ORDER, titleOf } from '../lib/constants';
import { Avatar, Button, Card, ConfirmDialog, EmptyState, PageLoader, ProgressBar, Tabs, cx } from '../components/ui';
import { ProjectStatusBadge, TaskRow } from '../components/TaskBits';
import KanbanBoard from '../components/KanbanBoard';
import AddMembersModal from '../components/AddMembersModal';
import ProjectTimeline from '../components/ProjectTimeline';

// The team leader's 3 steps for a project
const SetupSteps = ({ hasMembers, hasTasks, onAddMembers, onAddTask }) => {
  const steps = [
    {
      done: hasMembers,
      title: 'Add your team',
      text: 'Add the members who will work on this project.',
      action: (
        <Button size="sm" icon={UserPlus} onClick={onAddMembers}>
          Add members
        </Button>
      ),
    },
    {
      done: hasTasks,
      title: 'Create & assign tasks',
      text: 'Give each member their work.',
      action: (
        <Button size="sm" icon={ClipboardList} onClick={onAddTask} disabled={!hasMembers}>
          Assign a task
        </Button>
      ),
    },
    { done: false, title: 'Review their work', text: 'Members submit tasks; you approve or ask for changes.', action: null },
  ];
  const current = steps.findIndex((s) => !s.done);
  return (
    <Card className="mb-6 p-5">
      <h2 className="font-semibold text-slate-900">Set up this project</h2>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {steps.map((s, i) => (
          <div
            key={s.title}
            className={cx(
              'rounded-xl border p-4',
              s.done
                ? 'border-emerald-200 bg-emerald-50/50'
                : i === current
                  ? 'border-indigo-300 bg-indigo-50/40 ring-1 ring-indigo-200'
                  : 'border-slate-200',
            )}
          >
            <div className="flex items-center gap-2">
              {s.done ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              ) : (
                <span
                  className={cx(
                    'flex h-5 w-5 items-center justify-center rounded-full text-xs font-semibold',
                    i === current ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600',
                  )}
                >
                  {i + 1}
                </span>
              )}
              <p className={cx('text-sm font-medium', s.done ? 'text-emerald-800' : 'text-slate-900')}>{s.title}</p>
            </div>
            <p className="mt-1 pl-7 text-xs text-slate-500">{s.text}</p>
            {!s.done && s.action && i === current && <div className="mt-3 pl-7">{s.action}</div>}
          </div>
        ))}
      </div>
    </Card>
  );
};

const ProjectDetails = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { people, refreshKey, refresh, openTask, newTask, editProject, setTaskStatus } = useWorkspace();
  const [view, setView] = useState('list');
  const [addingMembers, setAddingMembers] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data: project, error } = useAsync(() => projectsApi.get(projectId).then((r) => r.project), [projectId, refreshKey]);
  const { data: tasks, setData: setTasks } = useAsync(() => tasksApi.byProject(projectId).then((r) => r.tasks), [projectId, refreshKey]);
  const { data: logs } = useAsync(
    () => (view === 'activity' ? activityApi.byProject(projectId).then((r) => r.logs) : Promise.resolve(null)),
    [projectId, refreshKey, view],
  );

  if (error) {
    return (
      <EmptyState
        title={error.status === 403 ? "You're not part of this project" : 'Project not found'}
        description={error.message}
        action={
          <Link to="/projects">
            <Button variant="secondary">Back to projects</Button>
          </Link>
        }
      />
    );
  }
  if (!project || !tasks) return <PageLoader />;

  const lead = canManageProject(project, user);
  const team = project.members;
  const showSetup = lead && (team.length === 0 || tasks.length === 0);
  const progress = progressOf(project.taskStats);
  const inReview = tasks.filter((t) => t.status === 'review');

  const move = async (task, status) => {
    setTasks((list) => list.map((t) => (t._id === task._id ? { ...t, status } : t)));
    try {
      await tasksApi.setStatus(task._id, status);
      refresh();
    } catch (e) {
      setTasks((list) => list.map((t) => (t._id === task._id ? { ...t, status: task.status } : t)));
      toast.error(e.message);
    }
  };

  const removeMember = async (member) => {
    try {
      await projectsApi.update(project._id, { members: team.filter((m) => m._id !== member._id).map((m) => m._id) });
      toast.success(`${member.name} removed from the team`);
      refresh();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await projectsApi.remove(project._id);
      toast.success('Project deleted');
      refresh();
      navigate('/projects');
    } catch (e) {
      toast.error(e.message);
      setDeleting(false);
    }
  };

  const taskCountFor = (id) => tasks.filter((t) => t.assignedTo?._id === id && t.status !== 'done').length;

  return (
    <>
      <Link to="/projects" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Projects
      </Link>

      <Card className="relative mb-6 overflow-hidden p-6">
        <div className="absolute inset-y-0 left-0 w-1.5" style={{ background: project.color }} />
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{project.title}</h1>
              <ProjectStatusBadge status={project.status} />
            </div>
            {project.description && <p className="mt-2 max-w-2xl whitespace-pre-wrap text-sm text-slate-600">{project.description}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
              <span>
                {titleOf(project.createdBy) || 'Team leader'}: <span className="font-medium text-slate-700">{project.createdBy?.name}</span>
              </span>
              {project.deadline && (
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-4 w-4" /> Due {fmtDate(project.deadline)}
                </span>
              )}
            </div>
          </div>
          {lead && (
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button variant="secondary" icon={Pencil} onClick={() => editProject(project)}>
                Edit
              </Button>
              {canDeleteProject(project, user) && (
                <Button variant="danger-ghost" icon={Trash2} onClick={() => setConfirmDelete(true)}>
                  Delete
                </Button>
              )}
              <Button icon={Plus} onClick={() => newTask({ projectId: project._id })}>
                Assign task
              </Button>
            </div>
          )}
        </div>
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-sm font-medium text-slate-700">Progress</span>
            <span className="text-lg font-semibold text-slate-900">{progress}%</span>
          </div>
          <ProgressBar value={progress} color={project.color} />
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {TASK_STATUS_ORDER.map((s) => (
              <span key={s} className="inline-flex items-center gap-1.5 text-slate-600">
                <span className={`h-2 w-2 rounded-full ${TASK_STATUS[s].dot}`} />
                {TASK_STATUS[s].label}: <span className="font-medium text-slate-900">{tasks.filter((t) => t.status === s).length}</span>
              </span>
            ))}
          </div>
        </div>
      </Card>

      <ProjectTimeline project={project} canEdit={lead} onEdit={() => editProject(project)} onChanged={refresh} />

      {showSetup && (
        <SetupSteps
          hasMembers={team.length > 0}
          hasTasks={tasks.length > 0}
          onAddMembers={() => setAddingMembers(true)}
          onAddTask={() => newTask({ projectId: project._id })}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {lead && inReview.length > 0 && (
            <Card className="border-violet-200">
              <div className="border-b border-violet-100 bg-violet-50/60 px-4 py-3">
                <h2 className="font-semibold text-violet-900">Waiting for your review ({inReview.length})</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {inReview.map((t) => (
                  <TaskRow key={t._id} task={t} onOpen={openTask} onStatus={setTaskStatus} showProject={false} />
                ))}
              </div>
            </Card>
          )}

          <div className="flex items-center justify-between">
            <Tabs
              value={view}
              onChange={setView}
              tabs={[
                { value: 'list', label: lead ? 'Tasks' : 'My tasks', icon: List, count: tasks.length },
                ...(lead ? [{ value: 'board', label: 'Board', icon: Columns3 }] : []),
                { value: 'activity', label: 'Activity', icon: Activity },
              ]}
            />
          </div>

          {view === 'list' && (
            <Card>
              {tasks.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title={lead ? 'No tasks yet' : 'No tasks for you here yet'}
                  description={
                    lead
                      ? team.length
                        ? 'Create tasks and assign them to your team.'
                        : 'Add your team first, then assign tasks.'
                      : 'Your team leader will assign you work.'
                  }
                  action={
                    lead &&
                    (team.length ? (
                      <Button icon={Plus} onClick={() => newTask({ projectId: project._id })}>
                        Assign a task
                      </Button>
                    ) : (
                      <Button icon={UserPlus} onClick={() => setAddingMembers(true)}>
                        Add members
                      </Button>
                    ))
                  }
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {tasks.map((t) => (
                    <TaskRow key={t._id} task={t} onOpen={openTask} onStatus={setTaskStatus} showProject={false} />
                  ))}
                </div>
              )}
            </Card>
          )}

          {view === 'board' && lead && (
            <KanbanBoard
              tasks={tasks}
              onMove={move}
              onOpen={openTask}
              onAdd={(status) => newTask({ projectId: project._id, status })}
              showProject={false}
            />
          )}

          {view === 'activity' && (
            <Card className="p-5">
              {!logs ? (
                <PageLoader />
              ) : logs.length === 0 ? (
                <EmptyState icon={Activity} title="No activity yet" />
              ) : (
                <ol className="relative space-y-5 border-l border-slate-200 pl-6">
                  {logs.map((l) => (
                    <li key={l._id} className="relative">
                      <Avatar user={l.userId} size="xs" className="absolute -left-[37px] top-0 ring-4 ring-white" />
                      <p className="text-sm text-slate-700">
                        <span className="font-medium text-slate-900">{l.userId?.name || 'Someone'}</span> {l.action}
                      </p>
                      <p className="text-xs text-slate-400">{fromNow(l.createdAt)}</p>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          )}
        </div>

        <Card className="h-fit">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="font-semibold text-slate-900">Team ({team.length + 1})</h2>
            {lead && (
              <Button size="sm" variant="secondary" icon={UserPlus} onClick={() => setAddingMembers(true)}>
                Add members
              </Button>
            )}
          </div>
          <ul className="divide-y divide-slate-100">
            <li className="flex items-center gap-3 px-4 py-3">
              <Avatar user={project.createdBy} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{project.createdBy?._id === user._id ? 'You' : project.createdBy?.name}</p>
                <p className="text-xs text-slate-500">{titleOf(project.createdBy) || 'Team leader'}</p>
              </div>
            </li>
            {team.map((m) => (
              <li key={m._id} className="group flex items-center gap-3 px-4 py-3">
                <Avatar user={m} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{m._id === user._id ? 'You' : m.name}</p>
                  <p className="text-xs text-slate-500">
                    {taskCountFor(m._id)} open task{taskCountFor(m._id) === 1 ? '' : 's'}
                  </p>
                </div>
                {lead && (
                  <>
                    <Button size="sm" variant="ghost" onClick={() => newTask({ projectId: project._id, assignedTo: m._id })}>
                      Assign
                    </Button>
                    <button
                      onClick={() => removeMember(m)}
                      className="rounded p-1 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                      title="Remove from project"
                      aria-label={`Remove ${m.name}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </>
                )}
              </li>
            ))}
            {team.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">No members yet.</li>}
          </ul>
        </Card>
      </div>

      {addingMembers && <AddMembersModal project={project} people={people} onClose={() => setAddingMembers(false)} onChanged={refresh} />}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete project?"
        message={`"${project.title}" and all ${tasks.length} of its tasks will be permanently deleted. This can't be undone.`}
        confirmLabel="Delete project"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={remove}
        loading={deleting}
      />
    </>
  );
};

export default ProjectDetails;
