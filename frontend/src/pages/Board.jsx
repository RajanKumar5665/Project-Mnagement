import { useState } from 'react';
import toast from 'react-hot-toast';
import { Columns3, Plus } from 'lucide-react';
import { tasksApi } from '../lib/api';
import { useWorkspace } from '../context/WorkspaceContext';
import useAsync from '../hooks/useAsync';
import { Button, Card, EmptyState, PageHeader, PageLoader, Select, Tabs } from '../components/ui';
import KanbanBoard from '../components/KanbanBoard';

const Board = () => {
  const { projects, refreshKey, openTask, newTask, refresh } = useWorkspace();
  const [projectId, setProjectId] = useState('');
  const [scope, setScope] = useState('all');

  const { data: tasks, loading, setData } = useAsync(
    () => tasksApi.list({ projectId: projectId || undefined, assignedTo: scope === 'mine' ? 'me' : undefined }).then((r) => r.tasks),
    [refreshKey, projectId, scope]
  );

  // Optimistic move: update locally first, roll back if the server rejects it
  const move = async (task, status) => {
    setData((list) => list.map((t) => (t._id === task._id ? { ...t, status } : t)));
    try {
      await tasksApi.setStatus(task._id, status);
      if (status === 'done') toast.success('Task completed');
      refresh();
    } catch (e) {
      setData((list) => list.map((t) => (t._id === task._id ? { ...t, status: task.status } : t)));
      toast.error(e.message);
    }
  };

  return (
    <>
      <PageHeader
        title="Board"
        description="Drag cards between columns to update their status."
        actions={<Button icon={Plus} onClick={() => newTask({ projectId })}>New task</Button>}
      />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Tabs
          value={scope}
          onChange={setScope}
          tabs={[
            { value: 'all', label: 'All tasks' },
            { value: 'mine', label: 'Assigned to me' },
          ]}
        />
        <Select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="sm:w-56">
          <option value="">All projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.title}
            </option>
          ))}
        </Select>
      </div>

      {loading && !tasks ? (
        <PageLoader />
      ) : projects.length === 0 ? (
        <Card>
          <EmptyState icon={Columns3} title="Nothing on the board yet" description="Create a project and add some tasks to see them here." />
        </Card>
      ) : (
        <KanbanBoard
          tasks={tasks || []}
          onMove={move}
          onOpen={openTask}
          onAdd={(status) => newTask({ status, projectId })}
          showProject={!projectId}
        />
      )}
    </>
  );
};

export default Board;
