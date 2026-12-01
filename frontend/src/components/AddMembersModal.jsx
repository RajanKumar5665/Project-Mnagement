import { useState } from 'react';
import toast from 'react-hot-toast';
import { Check, UserPlus, Users } from 'lucide-react';
import { projectsApi, usersApi } from '../lib/api';
import { Avatar, Button, Field, Input, Modal, Tabs, cx } from './ui';
import MemberCredentials from './MemberCredentials';

// Add people to a project: create a new member, or pick people already in your team
const AddMembersModal = ({ project, people, onClose, onChanged }) => {
  const inProject = new Set([project.createdBy?._id, ...project.members.map((m) => m._id)]);
  const available = people.filter((p) => !inProject.has(p._id));
  const [tab, setTab] = useState('new');
  const [form, setForm] = useState({ name: '', email: '' });
  const [selected, setSelected] = useState([]);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);

  const addNew = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Enter their name');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return toast.error('Enter a valid email');
    setSaving(true);
    try {
      const r = await usersApi.create({ name: form.name.trim(), email: form.email.trim(), projectId: project._id });
      setCreated({ user: r.user, password: r.tempPassword });
      onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const addExisting = async () => {
    setSaving(true);
    try {
      await projectsApi.update(project._id, { members: [...project.members.map((m) => m._id), ...selected] });
      toast.success(`${selected.length} member${selected.length === 1 ? '' : 's'} added to the team`);
      onChanged();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (created) {
    return (
      <Modal
        open
        onClose={onClose}
        size="sm"
        title="Member added"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setCreated(null);
                setForm({ name: '', email: '' });
              }}
            >
              Add another
            </Button>
            <Button onClick={onClose}>Done</Button>
          </>
        }
      >
        <MemberCredentials {...created} projectTitle={project.title} />
      </Modal>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Add team members"
      description={`People you add to "${project.title}" can be assigned its tasks.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          {tab === 'new' ? (
            <Button type="submit" form="add-member-form" icon={UserPlus} loading={saving}>
              Add member
            </Button>
          ) : (
            <Button onClick={addExisting} loading={saving} disabled={!selected.length}>
              Add {selected.length || ''} to team
            </Button>
          )}
        </>
      }
    >
      {available.length > 0 && (
        <div className="mb-5">
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'new', label: 'New member', icon: UserPlus },
              { value: 'existing', label: 'From my team', icon: Users, count: available.length },
            ]}
          />
        </div>
      )}

      {tab === 'new' ? (
        <form id="add-member-form" onSubmit={addNew} className="space-y-4">
          <Field label="Full name">
            <Input autoFocus value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Ravi Kumar" />
          </Field>
          <Field label="Email" hint="They'll use this to sign in. We'll create a password for you to share.">
            <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="ravi@company.com" />
          </Field>
        </form>
      ) : (
        <div className="scrollbar-thin max-h-72 space-y-1 overflow-y-auto">
          {available.map((p) => {
            const on = selected.includes(p._id);
            return (
              <button
                key={p._id}
                type="button"
                onClick={() => setSelected((s) => (on ? s.filter((id) => id !== p._id) : [...s, p._id]))}
                className={cx('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition', on ? 'bg-indigo-50' : 'hover:bg-slate-50')}
              >
                <Avatar user={p} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900">{p.name}</span>
                  <span className="block truncate text-xs text-slate-500">{p.email}</span>
                </span>
                <span className={cx('flex h-5 w-5 items-center justify-center rounded border', on ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300')}>
                  {on && <Check className="h-3.5 w-3.5 text-white" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Modal>
  );
};

export default AddMembersModal;
