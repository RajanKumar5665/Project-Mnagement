import { useState } from 'react';
import toast from 'react-hot-toast';
import { Check, Flag, Plus, X } from 'lucide-react';
import { projectsApi } from '../lib/api';
import { PROJECT_COLORS, PROJECT_STATUS, toInputDate } from '../lib/constants';
import { Button, Field, Input, Modal, Select, Textarea } from './ui';

// Step 1 of the team-leader flow. Members are added on the project page right after.
const ProjectFormModal = ({ project, onClose, onSaved }) => {
  const editing = !!project;
  const [form, setForm] = useState({
    title: project?.title || '',
    description: project?.description || '',
    status: project?.status || 'not started',
    startDate: toInputDate(project?.startDate || (project ? null : new Date())),
    deadline: toInputDate(project?.deadline),
    color: project?.color || PROJECT_COLORS[0],
    milestones: (project?.milestones || []).map((m) => ({ ...m, dueDate: toInputDate(m.dueDate) })),
  });
  const setMilestone = (i, patch) => setForm((f) => ({ ...f, milestones: f.milestones.map((m, j) => (j === i ? { ...m, ...patch } : m)) }));
  const addMilestone = () => setForm((f) => ({ ...f, milestones: [...f.milestones, { title: '', dueDate: '', done: false }] }));
  const removeMilestone = (i) => setForm((f) => ({ ...f, milestones: f.milestones.filter((_, j) => j !== i) }));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError('Give the project a name');
    if (form.startDate && form.deadline && form.deadline < form.startDate) return toast.error('The deadline must be after the start date');
    const outside = form.milestones.find(
      (m) => m.title.trim() && m.dueDate && ((form.startDate && m.dueDate < form.startDate) || (form.deadline && m.dueDate > form.deadline)),
    );
    if (outside) return toast.error(`"${outside.title}" falls outside the project dates`);
    setSaving(true);
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        startDate: form.startDate || null,
        deadline: form.deadline || null,
        milestones: form.milestones.filter((m) => m.title.trim()).map((m) => ({ ...m, title: m.title.trim(), dueDate: m.dueDate || null })),
      };
      const r = editing ? await projectsApi.update(project._id, payload) : await projectsApi.create(payload);
      toast.success(editing ? 'Project updated' : 'Project created - now add your team');
      onSaved(r.project, !editing);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={editing ? 'Edit project' : 'New project'}
      description={editing ? undefined : "Next you'll add your team members, then create and assign tasks."}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="project-form" loading={saving}>
            {editing ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={submit} className="space-y-4">
        <Field label="Project name" error={error}>
          <Input autoFocus value={form.title} onChange={set('title')} placeholder="e.g. Website redesign" />
        </Field>
        <Field label="Description">
          <Textarea value={form.description} onChange={set('description')} placeholder="What is this project about?" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Start date">
            <Input type="date" value={form.startDate} onChange={set('startDate')} />
          </Field>
          <Field label="Deadline" hint="When the whole project must be finished.">
            <Input type="date" value={form.deadline} min={form.startDate || undefined} onChange={set('deadline')} />
          </Field>
          {editing && (
            <Field label="Status">
              <Select value={form.status} onChange={set('status')}>
                {Object.entries(PROJECT_STATUS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </div>
        <Field label="Milestones" hint="Key checkpoints on the way to the deadline. Your team can see them.">
          <div className="space-y-2">
            {form.milestones.map((m, i) => (
              <div key={m._id || i} className="flex items-center gap-2">
                <Flag className="h-4 w-4 shrink-0 text-slate-400" />
                <Input value={m.title} onChange={(e) => setMilestone(i, { title: e.target.value })} placeholder="e.g. Design approved" />
                <Input
                  type="date"
                  className="w-44 shrink-0"
                  value={m.dueDate}
                  min={form.startDate || undefined}
                  max={form.deadline || undefined}
                  onChange={(e) => setMilestone(i, { dueDate: e.target.value })}
                />
                <Button type="button" variant="ghost" size="icon-sm" onClick={() => removeMilestone(i)} aria-label="Remove milestone">
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="secondary" size="sm" icon={Plus} onClick={addMilestone}>
              Add milestone
            </Button>
          </div>
        </Field>
        <Field label="Color">
          <div className="flex flex-wrap gap-2">
            {PROJECT_COLORS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setForm((f) => ({ ...f, color: c }))}
                className="flex h-8 w-8 items-center justify-center rounded-full transition hover:scale-110"
                style={{ background: c, boxShadow: form.color === c ? `0 0 0 2px white, 0 0 0 4px ${c}` : undefined }}
                aria-label={`Color ${c}`}
              >
                {form.color === c && <Check className="h-4 w-4 text-white" />}
              </button>
            ))}
          </div>
        </Field>
      </form>
    </Modal>
  );
};

export default ProjectFormModal;
