import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { differenceInCalendarDays } from 'date-fns';
import toast from 'react-hot-toast';
import { CalendarDays, FolderKanban, MoreHorizontal, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { projectsApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { PROJECT_STATUS, canDeleteProject, canManageProject, fmtDate, isLead, progressOf } from '../lib/constants';
import { AvatarStack, Button, Card, ConfirmDialog, EmptyState, Input, PageHeader, ProgressBar, Tabs } from '../components/ui';
import { ProjectStatusBadge } from '../components/TaskBits';

const ProjectMenu = ({ onEdit, onDelete }) => {
  const [open, setOpen] = useState(false);
  if (!onEdit && !onDelete) return null;
  return (
    <div className="relative" onClick={(e) => e.preventDefault()}>
      <button
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        aria-label="Project options"
      >
        <MoreHorizontal className="h-5 w-5" />
      </button>
      {open && (
        <div className="absolute right-0 z-10 mt-1 w-36 animate-fade-in rounded-lg border border-slate-200 bg-white p-1 shadow-pop">
          {onEdit && (
            <button onMouseDown={onEdit} className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
              <Pencil className="h-4 w-4" /> Edit
            </button>
          )}
          {onDelete && (
            <button onMouseDown={onDelete} className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-rose-600 hover:bg-rose-50">
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const ProjectCard = ({ project, onEdit, onDelete }) => {
  const progress = progressOf(project.taskStats);
  const daysLeft = project.deadline ? differenceInCalendarDays(new Date(project.deadline), new Date()) : null;
  const people = [project.createdBy, ...(project.members || [])].filter(Boolean);
  return (
    <Link to={`/projects/${project._id}`} className="group block">
      <Card className="relative flex h-full flex-col overflow-hidden p-5 transition group-hover:border-slate-300 group-hover:shadow-md">
        <div className="absolute inset-x-0 top-0 h-1" style={{ background: project.color }} />
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-base font-semibold text-white"
              style={{ background: project.color }}
            >
              {project.title[0]?.toUpperCase()}
            </span>
            <div className="min-w-0">
              <h3 className="truncate font-semibold text-slate-900 group-hover:text-indigo-600">{project.title}</h3>
              <ProjectStatusBadge status={project.status} />
            </div>
          </div>
          <ProjectMenu onEdit={onEdit} onDelete={onDelete} />
        </div>
        <p className="mt-3 line-clamp-2 min-h-[40px] text-sm text-slate-500">{project.description || 'No description'}</p>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-xs">
            <span className="text-slate-500">
              {project.taskStats.done} of {project.taskStats.total} tasks done
            </span>
            <span className="font-medium text-slate-700">{progress}%</span>
          </div>
          <ProgressBar value={progress} color={project.color} />
        </div>
        <div className="mt-auto flex items-center justify-between pt-4">
          <AvatarStack users={people} />
          <div className="flex items-center gap-3 text-xs text-slate-500">
            {project.taskStats.overdue > 0 && <span className="font-medium text-rose-600">{project.taskStats.overdue} overdue</span>}
            {project.deadline && (
              <span
                className={`inline-flex items-center gap-1 ${daysLeft < 0 && project.status !== 'completed' ? 'font-medium text-rose-600' : ''}`}
                title={`${fmtDate(project.startDate || project.createdAt)} → ${fmtDate(project.deadline)}`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                {project.status === 'completed'
                  ? fmtDate(project.deadline, 'MMM d')
                  : daysLeft < 0
                    ? `${-daysLeft}d late`
                    : daysLeft === 0
                      ? 'Due today'
                      : `${daysLeft}d left`}
              </span>
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
};

const Projects = () => {
  const { user } = useAuth();
  const { projects, newProject, editProject, refresh } = useWorkspace();
  const lead = isLead(user);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(
    () =>
      projects.filter(
        (p) => (status === 'all' || p.status === status) && (!query || `${p.title} ${p.description}`.toLowerCase().includes(query.toLowerCase())),
      ),
    [projects, query, status],
  );

  const remove = async () => {
    setDeleting(true);
    try {
      await projectsApi.remove(toDelete._id);
      toast.success('Project deleted');
      setToDelete(null);
      refresh();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Projects"
        description={`${projects.length} project${projects.length === 1 ? '' : 's'} you're part of`}
        actions={
          lead && (
            <Button icon={Plus} onClick={newProject}>
              New project
            </Button>
          )
        }
      />

      {projects.length > 0 && (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="overflow-x-auto">
            <Tabs
              value={status}
              onChange={setStatus}
              tabs={[
                { value: 'all', label: 'All', count: projects.length },
                ...Object.entries(PROJECT_STATUS).map(([k, v]) => ({
                  value: k,
                  label: v.label,
                  count: projects.filter((p) => p.status === k).length,
                })),
              ]}
            />
          </div>
          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter projects…" className="pl-9" />
          </div>
        </div>
      )}

      {projects.length === 0 ? (
        <Card>
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            description={
              lead
                ? 'Start a project, add your team members, then assign them tasks.'
                : "You'll see projects here once your team leader adds you to one."
            }
            action={
              lead && (
                <Button icon={Plus} onClick={newProject}>
                  Create your first project
                </Button>
              )
            }
          />
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState icon={Search} title="No matching projects" description="Try a different search or filter." />
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <ProjectCard
              key={p._id}
              project={p}
              onEdit={canManageProject(p, user) ? () => editProject(p) : undefined}
              onDelete={canDeleteProject(p, user) ? () => setToDelete(p) : undefined}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="Delete project?"
        message={`"${toDelete?.title}" and all ${toDelete?.taskStats?.total || 0} of its tasks will be permanently deleted. This can't be undone.`}
        confirmLabel="Delete project"
        onCancel={() => setToDelete(null)}
        onConfirm={remove}
        loading={deleting}
      />
    </>
  );
};

export default Projects;
