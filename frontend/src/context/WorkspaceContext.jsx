import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authApi, projectsApi, tasksApi } from '../lib/api';
import { useAuth } from './AuthContext';
import TaskFormModal from '../components/TaskFormModal';
import ProjectFormModal from '../components/ProjectFormModal';
import TaskDrawer from '../components/TaskDrawer';
import { Button, Field, Modal, Textarea } from '../components/ui';

const WorkspaceContext = createContext(null);
export const useWorkspace = () => useContext(WorkspaceContext);

const STATUS_TOAST = {
  'in-progress': 'Task started',
  review: 'Submitted - your team leader will review it',
  done: 'Task marked as done',
  pending: 'Moved to To do',
};

// Team leader asks for changes on submitted work; the note is shown to the member
const RequestChangesModal = ({ task, onClose, onDone }) => {
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    if (!note.trim()) return toast.error('Tell them what needs to change');
    setSaving(true);
    try {
      await tasksApi.review(task._id, 'changes', note.trim());
      toast.success(`Sent back to ${task.assignedTo?.name?.split(' ')[0] || 'the member'}`);
      onDone();
    } catch (e) {
      toast.error(e.message);
      setSaving(false);
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Request changes"
      description={`"${task.title}" will go back to ${task.assignedTo?.name || 'the member'} with your note.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving}>
            Send back
          </Button>
        </>
      }
    >
      <Field label="What needs to change?">
        <Textarea autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Please add the forgot-password link and fix the button colour" />
      </Field>
    </Modal>
  );
};

// Shared data (projects, people) and global editors (task form, project form, task details, review)
export const WorkspaceProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState(null);
  const [people, setPeople] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [taskForm, setTaskForm] = useState(null); // { task?, defaults? }
  const [projectForm, setProjectForm] = useState(null); // { project? }
  const [openTaskId, setOpenTaskId] = useState(null);
  const [changesFor, setChangesFor] = useState(null); // task awaiting a "request changes" note

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  useEffect(() => {
    if (!isAuthenticated) return;
    setProjectsLoading(true);
    setProjectsError(null);
    projectsApi
      .list()
      .then((r) => setProjects(r.projects))
      .catch((e) => {
        setProjectsError(e);
        toast.error(e.message);
      })
      .finally(() => setProjectsLoading(false));
  }, [isAuthenticated, refreshKey]);

  useEffect(() => {
    if (!isAuthenticated) return;
    authApi.directory().then((r) => setPeople(r.users)).catch(() => {});
  }, [isAuthenticated, refreshKey]);

  const value = useMemo(
    () => ({
      projects,
      projectsLoading,
      projectsError,
      people,
      refreshKey,
      refresh,
      openTask: (id) => setOpenTaskId(id),
      setTaskStatus: async (task, status) => {
        try {
          await tasksApi.setStatus(task._id, status);
          toast.success(STATUS_TOAST[status]);
          refresh();
        } catch (e) {
          toast.error(e.message);
        }
      },
      approveTask: async (task) => {
        try {
          await tasksApi.review(task._id, 'approve');
          toast.success(`Approved "${task.title}"`);
          refresh();
        } catch (e) {
          toast.error(e.message);
        }
      },
      requestChanges: (task) => setChangesFor(task),
      newTask: (defaults = {}) => setTaskForm({ defaults }),
      editTask: (task) => setTaskForm({ task }),
      newProject: () => setProjectForm({}),
      editProject: (project) => setProjectForm({ project }),
    }),
    [projects, projectsLoading, projectsError, people, refreshKey, refresh]
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
      {taskForm && (
        <TaskFormModal
          {...taskForm}
          projects={projects}
          people={people}
          onClose={() => setTaskForm(null)}
          onSaved={() => {
            setTaskForm(null);
            refresh();
          }}
        />
      )}
      {projectForm && (
        <ProjectFormModal
          {...projectForm}
          onClose={() => setProjectForm(null)}
          onSaved={(saved, isNew) => {
            setProjectForm(null);
            refresh();
            // Next step after creating a project: add the team on its page
            if (isNew) navigate(`/projects/${saved._id}?setup=1`);
          }}
        />
      )}
      {changesFor && (
        <RequestChangesModal
          task={changesFor}
          onClose={() => setChangesFor(null)}
          onDone={() => {
            setChangesFor(null);
            refresh();
          }}
        />
      )}
      <TaskDrawer
        taskId={openTaskId}
        onClose={() => setOpenTaskId(null)}
        onEdit={(task) => setTaskForm({ task })}
        onChanged={refresh}
        refreshKey={refreshKey}
      />
    </WorkspaceContext.Provider>
  );
};
