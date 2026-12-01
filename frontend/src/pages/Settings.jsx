import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BadgeCheck, BarChart3, CheckCircle2, FolderKanban, Hourglass, KeyRound, LogOut, Play, UserRound } from 'lucide-react';
import { authApi, tasksApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import useAsync from '../hooks/useAsync';
import { fmtDate, isLead, titleOf } from '../lib/constants';
import { Avatar, Badge, Button, Card, Field, Input, PageHeader, ProgressBar, StatCard } from '../components/ui';
import { TaskRow } from '../components/TaskBits';
import RoleTitlePicker from '../components/RoleTitlePicker';

const Section = ({ icon: Icon, title, description, children }) => (
  <Card className="grid gap-6 p-6 md:grid-cols-3">
    <div>
      <div className="flex items-center gap-2">
        <Icon className="h-5 w-5 text-slate-400" />
        <h2 className="font-semibold text-slate-900">{title}</h2>
      </div>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
    <div className="md:col-span-2">{children}</div>
  </Card>
);

// A member's own record: projects, completed work, what they're on right now
const MyWork = () => {
  const { projects, refreshKey, openTask, setTaskStatus } = useWorkspace();
  const { data: tasks } = useAsync(() => tasksApi.list().then((r) => r.tasks), [refreshKey]);
  const list = useMemo(() => tasks || [], [tasks]);
  const count = (s) => list.filter((t) => t.status === s).length;
  const current = list.filter((t) => t.status === 'in-progress');
  const perProject = projects
    .map((p) => {
      const mine = list.filter((t) => t.projectId?._id === p._id);
      return { project: p, total: mine.length, done: mine.filter((t) => t.status === 'done').length };
    })
    .filter((r) => r.total > 0);

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-slate-400" />
        <h2 className="font-semibold text-slate-900">My work</h2>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={FolderKanban} label="Projects" value={projects.length} hint={`Worked on ${perProject.length}`} tone="indigo" />
        <StatCard icon={CheckCircle2} label="Tasks completed" value={count('done')} hint={`of ${list.length} assigned`} tone="emerald" />
        <StatCard icon={Play} label="Working on now" value={current.length} tone="blue" />
        <StatCard icon={Hourglass} label="Waiting for review" value={count('review')} tone="amber" />
      </div>

      <h3 className="mb-2 mt-6 text-sm font-semibold text-slate-900">Currently working on</h3>
      {current.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500">
          Nothing in progress. Pick a task from your <Link to="/dashboard" className="font-medium text-indigo-600">dashboard</Link> and click Start.
        </p>
      ) : (
        <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {current.map((t) => (
            <TaskRow key={t._id} task={t} onOpen={openTask} onStatus={setTaskStatus} />
          ))}
        </div>
      )}

      {perProject.length > 0 && (
        <>
          <h3 className="mb-3 mt-6 text-sm font-semibold text-slate-900">My contribution by project</h3>
          <div className="space-y-4">
            {perProject.map(({ project, total, done }) => (
              <Link key={project._id} to={`/projects/${project._id}`} className="block">
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium text-slate-800">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: project.color }} />
                    {project.title}
                  </span>
                  <span className="text-slate-500">
                    {done} of {total} tasks done
                  </span>
                </div>
                <ProgressBar value={(done / total) * 100} color={project.color} />
              </Link>
            ))}
          </div>
        </>
      )}
    </Card>
  );
};

const Profile = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const lead = isLead(user);
  const [profile, setProfile] = useState({ name: user.name, email: user.email, title: user.title || '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwError, setPwError] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const profileChanged =
    profile.name.trim() !== user.name || profile.email.trim() !== user.email || (lead && profile.title.trim() !== (user.title || ''));

  const saveProfile = async (e) => {
    e.preventDefault();
    if (!profile.name.trim()) return toast.error('Name cannot be empty');
    if (lead && !profile.title.trim()) return toast.error('Choose or type your role');
    setSavingProfile(true);
    try {
      const r = await authApi.updateProfile({
        name: profile.name.trim(),
        email: profile.email.trim(),
        ...(lead ? { title: profile.title.trim() } : {}),
      });
      updateUser(r.user);
      setProfile({ name: r.user.name, email: r.user.email, title: r.user.title || '' });
      toast.success('Profile saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 6) return setPwError('New password must be at least 6 characters');
    if (pw.newPassword !== pw.confirm) return setPwError("New passwords don't match");
    setPwError('');
    setSavingPw(true);
    try {
      await authApi.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed');
    } catch (err) {
      setPwError(err.message);
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <>
      <PageHeader title="Profile" description={lead ? 'Your details and role.' : 'Your details and a summary of your work.'} />
      <div className="space-y-6">
        <Card className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center">
          <Avatar user={user} size="xl" />
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-slate-900">{user.name}</h2>
            <p className="text-sm text-slate-500">{user.email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Badge className="bg-indigo-50 text-indigo-700 ring-indigo-200">{titleOf(user)}</Badge>
              <span className="text-xs text-slate-400">Joined {fmtDate(user.createdAt, 'MMMM yyyy')}</span>
            </div>
          </div>
        </Card>

        {!lead && <MyWork />}

        <Section
          icon={UserRound}
          title="Details"
          description={lead ? 'Your name, email and role are visible to your team.' : 'Your name and email are visible to your team leader.'}
        >
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <Input value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} />
              </Field>
              <Field label="Email">
                <Input type="email" value={profile.email} onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))} />
              </Field>
            </div>
            {lead ? (
              <Field label="Your role">
                <RoleTitlePicker value={profile.title} onChange={(title) => setProfile((p) => ({ ...p, title }))} />
              </Field>
            ) : (
              <p className="flex items-center gap-2 text-sm text-slate-500">
                <BadgeCheck className="h-4 w-4" /> You're a team member. Your team leader manages projects and tasks.
              </p>
            )}
            <div className="flex justify-end">
              <Button type="submit" loading={savingProfile} disabled={!profileChanged}>
                Save
              </Button>
            </div>
          </form>
        </Section>

        <Section icon={KeyRound} title="Password" description="Use at least 6 characters. You'll stay signed in on this device.">
          <form onSubmit={savePassword} className="space-y-4">
            <Field label="Current password">
              <Input
                type="password"
                autoComplete="current-password"
                value={pw.currentPassword}
                onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="New password">
                <Input type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))} />
              </Field>
              <Field label="Confirm new password" error={pwError}>
                <Input type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} />
              </Field>
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={savingPw} disabled={!pw.currentPassword || !pw.newPassword}>
                Change password
              </Button>
            </div>
          </form>
        </Section>

        <Section icon={LogOut} title="Session" description="Sign out of TaskFlow on this device.">
          <Button
            variant="secondary"
            icon={LogOut}
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
          >
            Log out
          </Button>
        </Section>
      </div>
    </>
  );
};

export default Profile;
