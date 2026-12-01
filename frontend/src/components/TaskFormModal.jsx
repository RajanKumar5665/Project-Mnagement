import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { UserPlus } from 'lucide-react';
import { tasksApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { PRIORITY, PRIORITY_ORDER, TASK_STATUS, TASK_STATUS_ORDER, canManageProject, toInputDate } from '../lib/constants';
import { Avatar, Button, Field, Input, Modal, Select, Textarea } from './ui';

// Step 2 of the team-leader flow: create a task and assign it to a project member
const TaskFormModal = ({ task, defaults = {}, projects, onClose, onSaved }) => {
  const { user } = useAuth();
  const editing = !!task;
  // Only projects where this user is the team leader can get new tasks
  const leadProjects = useMemo(() => projects.filter((p) => canManageProject(p, user)), [projects, user]);
  const [form, setForm] = useState(() => {
    const withAssignee = defaults.assignedTo && leadProjects.find((p) => p.members.some((m) => m._id === defaults.assignedTo));
    const projectId = task?.projectId?._id || task?.projectId || defaults.projectId || withAssignee?._id || leadProjects[0]?._id || '';
    return {
      title: task?.title || '',
      description: task?.description || '',
      projectId,
      assignedTo: task?.assignedTo?._id || defaults.assignedTo || '',
      status: task?.status || defaults.status || 'pending',
      priority: task?.priority || 'medium',
      deadline: toInputDate(task?.deadline || defaults.deadline),
    };
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const project = projects.find((p) => p._id === form.projectId);
  const team = useMemo(() => (project ? [...project.members, project.createdBy].filter(Boolean) : []), [project]);
  const members = project?.members || [];
  const assignee = team.find((p) => p._id === form.assignedTo);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.title.trim()) errs.title = 'Give the task a title';
    if (!form.projectId) errs.projectId = 'Choose a project';
    if (!form.assignedTo) errs.assignedTo = 'Choose who should do this';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const payload = { ...form, title: form.title.trim(), deadline: form.deadline || null };
      if (editing) {
        const { projectId: _projectId, ...rest } = payload;
        await tasksApi.update(task._id, rest);
        toast.success('Task updated');
      } else {
        await tasksApi.create(payload);
        toast.success(`Task assigned to ${form.assignedTo === user._id ? 'you' : assignee?.name}`);
      }
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!editing && leadProjects.length === 0) {
    return (
      <Modal open onClose={onClose} title="Create a project first" size="sm" footer={<Button onClick={onClose}>Got it</Button>}>
        <p className="text-sm text-slate-600">Tasks belong to a project. Go to Projects, create one and add your team members - then you can assign tasks.</p>
      </Modal>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? 'Edit task' : 'Assign a task'}
      description={editing ? undefined : 'Describe the work and choose a team member to do it.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="task-form" loading={saving}>
            {editing ? 'Save changes' : 'Assign task'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={submit} className="space-y-4">
        <Field label="Project" error={errors.projectId} hint={editing ? 'Tasks stay in their project.' : undefined}>
          <Select
            value={form.projectId}
            onChange={(e) => setForm((f) => ({ ...f, projectId: e.target.value, assignedTo: '' }))}
            disabled={editing}
          >
            {!form.projectId && <option value="">Select a project</option>}
            {(editing ? projects : leadProjects).map((p) => (
              <option key={p._id} value={p._id}>
                {p.title}
              </option>
            ))}
          </Select>
        </Field>

        <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
          {project && members.length === 0 ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <p className="flex-1 text-sm text-slate-700">
                <b>This project has no members yet.</b> Add your team on the project page, then assign tasks to them.
              </p>
              <Link to={`/projects/${project._id}?setup=1`} onClick={onClose}>
                <Button size="sm" icon={UserPlus}>
                  Add members
                </Button>
              </Link>
            </div>
          ) : (
            <Field
              label="Assign to"
              error={errors.assignedTo}
              hint={assignee && assignee._id !== user._id ? `${assignee.name.split(' ')[0]} will see this on their dashboard and submit it to you for review.` : undefined}
            >
              <div className="flex items-center gap-2">
                {assignee && <Avatar user={assignee} size="sm" />}
                <Select value={form.assignedTo} onChange={set('assignedTo')}>
                  <option value="">Choose a team member…</option>
                  {members.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                  {project?.createdBy && (
                    <option value={project.createdBy._id}>{project.createdBy._id === user._id ? 'Myself' : `${project.createdBy.name} (team leader)`}</option>
                  )}
                </Select>
              </div>
            </Field>
          )}
        </div>

        <Field label="What needs to be done?" error={errors.title}>
          <Input autoFocus value={form.title} onChange={set('title')} placeholder="e.g. Design the login page" />
        </Field>
        <Field label="Details" hint="Optional - instructions, links, or what 'done' looks like.">
          <Textarea value={form.description} onChange={set('description')} placeholder="Any extra information for the person doing this" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Due date">
            <Input type="date" value={form.deadline} onChange={set('deadline')} />
          </Field>
          <Field label="Priority">
            <Select value={form.priority} onChange={set('priority')}>
              {PRIORITY_ORDER.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY[p].label}
                </option>
              ))}
            </Select>
          </Field>
          {editing && (
            <Field label="Status">
              <Select value={form.status} onChange={set('status')}>
                {TASK_STATUS_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {TASK_STATUS[s].label}
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default TaskFormModal;
