import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { isToday, isYesterday, format } from 'date-fns';
import { Activity } from 'lucide-react';
import { activityApi } from '../lib/api';
import { useWorkspace } from '../context/WorkspaceContext';
import useAsync from '../hooks/useAsync';
import { Avatar, Card, EmptyState, PageHeader, PageLoader, Select } from '../components/ui';

const dayLabel = (d) => (isToday(d) ? 'Today' : isYesterday(d) ? 'Yesterday' : format(d, 'EEEE, MMMM d'));

const ActivityLog = () => {
  const { projects, people, refreshKey, openTask } = useWorkspace();
  const [projectId, setProjectId] = useState('');
  const [userId, setUserId] = useState('');

  const { data: logs } = useAsync(
    () => (projectId ? activityApi.byProject(projectId) : activityApi.recent(200)).then((r) => r.logs),
    [projectId, refreshKey]
  );

  const groups = useMemo(() => {
    const out = [];
    (logs || [])
      .filter((l) => !userId || l.userId?._id === userId)
      .forEach((l) => {
        const label = dayLabel(new Date(l.createdAt));
        if (out.at(-1)?.label !== label) out.push({ label, items: [] });
        out.at(-1).items.push(l);
      });
    return out;
  }, [logs, userId]);

  return (
    <>
      <PageHeader
        title="Activity"
        description="Everything that's happened across your projects."
        actions={
          <>
            <Select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-48">
              <option value="">All projects</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title}
                </option>
              ))}
            </Select>
            <Select value={userId} onChange={(e) => setUserId(e.target.value)} className="w-44">
              <option value="">Everyone</option>
              {people.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </>
        }
      />

      {!logs ? (
        <PageLoader />
      ) : groups.length === 0 ? (
        <Card>
          <EmptyState icon={Activity} title="No activity yet" description="Creating projects, tasks and comments will show up here." />
        </Card>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.label}>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{g.label}</h2>
              <Card className="divide-y divide-slate-100">
                {g.items.map((l) => (
                  <div key={l._id} className="flex items-start gap-3 px-4 py-3">
                    <Avatar user={l.userId} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-700">
                        <span className="font-medium text-slate-900">{l.userId?.name || 'Someone'}</span>{' '}
                        {l.taskId ? (
                          <button onClick={() => openTask(l.taskId._id)} className="text-left hover:text-indigo-600 hover:underline">
                            {l.action}
                          </button>
                        ) : (
                          l.action
                        )}
                      </p>
                      {l.projectId && (
                        <Link to={`/projects/${l.projectId._id}`} className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-indigo-600">
                          <span className="h-2 w-2 rounded-full" style={{ background: l.projectId.color }} />
                          {l.projectId.title}
                        </Link>
                      )}
                    </div>
                    <span className="shrink-0 text-xs text-slate-400">{format(new Date(l.createdAt), 'h:mm a')}</span>
                  </div>
                ))}
              </Card>
            </section>
          ))}
        </div>
      )}
    </>
  );
};

export default ActivityLog;
