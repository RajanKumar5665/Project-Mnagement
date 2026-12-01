import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, ClipboardList, Copy, Pencil, Search, Trash2, UserPlus, Users } from 'lucide-react';
import { usersApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import useAsync from '../hooks/useAsync';
import { ROLES, fromNow } from '../lib/constants';
import { Avatar, Badge, Button, Card, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, Select, Skeleton, cx } from '../components/ui';

// Step 1 of the flow: add a member. Step 2 (shown after saving): share login + assign a task.
const MemberFormModal = ({ member, isAdmin, onClose, onSaved, onAssign }) => {
  const editing = !!member;
  const [form, setForm] = useState({ name: member?.name || '', email: member?.email || '', password: '', role: member?.role || 'member' });
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null); // { user, password }
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.password && form.password.length < 6) return toast.error('Password must be at least 6 characters');
    setSaving(true);
    try {
      if (editing) {
        await usersApi.update(member._id, { name: form.name, email: form.email, role: form.role });
        toast.success('Member updated');
        onSaved();
      } else {
        const r = await usersApi.create({ name: form.name.trim(), email: form.email.trim(), password: form.password || undefined, role: form.role });
        setCreated({ user: r.user, password: form.password || r.tempPassword });
        onSaved({ keepOpen: true });
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (created) {
    const message = `Hi ${created.user.name.split(' ')[0]}, you've been added to TaskFlow.\nSign in at ${window.location.origin}/login\nEmail: ${created.user.email}\nPassword: ${created.password}`;
    return (
      <Modal
        open
        onClose={onClose}
        title="Member added"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Done
            </Button>
            <Button icon={ClipboardList} onClick={() => onAssign(created.user)}>
              Assign a task now
            </Button>
          </>
        }
      >
        <div className="flex items-center gap-3 rounded-lg bg-emerald-50 p-3">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <p className="text-sm text-emerald-800">
            <span className="font-medium">{created.user.name}</span> can now be assigned tasks.
          </p>
        </div>
        <p className="mb-2 mt-4 text-sm font-medium text-slate-700">Send them their login details:</p>
        <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">{message}</pre>
        <Button
          variant="secondary"
          icon={Copy}
          className="mt-3 w-full"
          onClick={() =>
            navigator.clipboard
              .writeText(message)
              .then(() => toast.success('Copied - paste it in WhatsApp, email or Slack'))
              .catch(() => toast.error('Could not copy, please select the text manually'))
          }
        >
          Copy message
        </Button>
        <p className="mt-3 text-xs text-slate-500">This password is shown only once. They can change it in their Profile.</p>
      </Modal>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? 'Edit member' : 'Add a member'}
      description={editing ? undefined : 'Add the people who will work on tasks. After this you can assign them work.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="member-form" loading={saving}>
            {editing ? 'Save changes' : 'Add member'}
          </Button>
        </>
      }
    >
      <form id="member-form" onSubmit={submit} className="space-y-4">
        <Field label="Full name">
          <Input autoFocus required value={form.name} onChange={set('name')} placeholder="e.g. Ravi Kumar" />
        </Field>
        <Field label="Email" hint={editing ? undefined : 'They will use this email to sign in.'}>
          <Input required type="email" value={form.email} onChange={set('email')} placeholder="ravi@company.com" />
        </Field>
        {!editing && (
          <Field label="Password" hint="Optional - leave empty and we'll create one for you to share.">
            <Input type="text" value={form.password} onChange={set('password')} placeholder="Auto-generate" />
          </Field>
        )}
        {isAdmin && (
          <Field label="Role">
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                ['member', 'Works on assigned tasks'],
                ['manager', 'Adds members, assigns work'],
                ['admin', 'Full access'],
              ].map(([role, text]) => (
                <button
                  type="button"
                  key={role}
                  onClick={() => setForm((f) => ({ ...f, role }))}
                  className={cx(
                    'rounded-lg border p-3 text-left transition',
                    form.role === role ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-slate-200 hover:border-slate-300',
                  )}
                >
                  <p className="text-sm font-medium text-slate-900">{ROLES[role].label}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{text}</p>
                </button>
              ))}
            </div>
          </Field>
        )}
      </form>
    </Modal>
  );
};

const Members = () => {
  const { user: me, hasRole } = useAuth();
  const isAdmin = hasRole('admin');
  // Admins manage everyone; team leaders manage the members they added
  const manageable = (u) => u._id !== me._id && (isAdmin || (u.createdBy === me._id && u.role === 'member'));
  const { refresh, newTask } = useWorkspace();
  const { data: users, reload } = useAsync(() => usersApi.list().then((r) => r.users), []);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [editing, setEditing] = useState(null); // member object, or {} when adding
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(
    () => (users || []).filter((u) => (!role || u.role === role) && (!query || `${u.name} ${u.email}`.toLowerCase().includes(query.toLowerCase()))),
    [users, query, role],
  );

  const changed = () => {
    reload();
    refresh();
  };

  const assignTo = (member) => {
    setEditing(null);
    newTask({ assignedTo: member._id });
  };

  const toggleActive = async (u) => {
    try {
      const r = await usersApi.setActive(u._id, !u.isActive);
      toast.success(r.message);
      changed();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await usersApi.remove(toDelete._id);
      toast.success('Member removed');
      setToDelete(null);
      changed();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDeleting(false);
    }
  };

  const others = (users || []).filter((u) => u._id !== me._id);

  return (
    <>
      <PageHeader
        title="Members"
        description="Everyone in your team. Tip: add members from a project page so they join that project straight away."
        actions={
          <Button icon={UserPlus} onClick={() => setEditing({})}>
            Add member
          </Button>
        }
      />

      {users && others.length === 0 && (
        <Card className="mb-6 border-indigo-200 bg-indigo-50/50 p-6">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100">
              <UserPlus className="h-6 w-6 text-indigo-600" />
            </span>
            <div className="flex-1">
              <h2 className="font-semibold text-slate-900">Add your first member</h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Before you can give someone a task, add them here with their name and email. Then click <b>Assign task</b> next to their name.
              </p>
            </div>
            <Button icon={UserPlus} onClick={() => setEditing({})}>
              Add member
            </Button>
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or email…" className="pl-9" />
          </div>
          <Select value={role} onChange={(e) => setRole(e.target.value)} className="sm:w-44">
            <option value="">All roles</option>
            {Object.entries(ROLES).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </Select>
        </div>

        {!users ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={Users} title="No members found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/80 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Member</th>
                  <th className="px-3 py-2.5 font-medium">Role</th>
                  <th className="hidden px-3 py-2.5 font-medium md:table-cell">Tasks</th>
                  <th className="hidden px-3 py-2.5 font-medium lg:table-cell">Last login</th>
                  <th className="px-3 py-2.5 font-medium">Active</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((u) => {
                  const self = u._id === me._id;
                  return (
                    <tr key={u._id} className={cx(!u.isActive && 'bg-slate-50/60')}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar user={u} size="sm" className={cx(!u.isActive && 'opacity-50')} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900">
                              {u.name} {self && <span className="font-normal text-slate-400">(you)</span>}
                            </p>
                            <p className="truncate text-xs text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <Badge className={ROLES[u.role]?.badge}>{ROLES[u.role]?.label}</Badge>
                      </td>
                      <td className="hidden px-3 py-3 text-slate-600 md:table-cell">
                        {u.taskCount - u.completedCount} open · {u.completedCount} done
                      </td>
                      <td className="hidden px-3 py-3 text-slate-500 lg:table-cell">{u.lastLogin ? fromNow(u.lastLogin) : 'Never'}</td>
                      {
                        <td className="px-3 py-3">
                          <button
                            disabled={!manageable(u)}
                            onClick={() => toggleActive(u)}
                            title={
                              !manageable(u)
                                ? 'Only the person who added them (or an admin) can change this'
                                : u.isActive
                                  ? 'Click to deactivate'
                                  : 'Click to activate'
                            }
                            className={cx(
                              'relative inline-flex h-5 w-9 items-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-50',
                              u.isActive ? 'bg-emerald-500' : 'bg-slate-300',
                            )}
                          >
                            <span
                              className={cx(
                                'inline-block h-4 w-4 rounded-full bg-white shadow transition',
                                u.isActive ? 'translate-x-[18px]' : 'translate-x-0.5',
                              )}
                            />
                          </button>
                        </td>
                      }
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {u.isActive && (
                            <Button variant="secondary" size="sm" icon={ClipboardList} onClick={() => assignTo(u)}>
                              Assign task
                            </Button>
                          )}
                          {manageable(u) && (
                            <Button variant="ghost" size="icon-sm" onClick={() => setEditing(u)} aria-label={`Edit ${u.name}`}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                          )}
                          {manageable(u) && (
                            <Button variant="danger-ghost" size="icon-sm" onClick={() => setToDelete(u)} aria-label={`Remove ${u.name}`}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {editing && (
        <MemberFormModal
          member={editing._id ? editing : null}
          isAdmin={isAdmin}
          onClose={() => setEditing(null)}
          onSaved={({ keepOpen } = {}) => {
            if (!keepOpen) setEditing(null);
            changed();
          }}
          onAssign={assignTo}
        />
      )}
      <ConfirmDialog
        open={!!toDelete}
        title="Remove member?"
        message={`${toDelete?.name} will lose access and be removed from all projects. Their tasks stay but show as unassigned.`}
        confirmLabel="Remove member"
        onCancel={() => setToDelete(null)}
        onConfirm={remove}
        loading={deleting}
      />
    </>
  );
};

export default Members;
