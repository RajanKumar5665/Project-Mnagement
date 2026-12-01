import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CalendarDays, Flag, FolderKanban, Pencil, Send, Trash2, User, X } from 'lucide-react';
import { tasksApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { canReviewTask, fmtDate, fromNow } from '../lib/constants';
import { Avatar, Button, ConfirmDialog, Drawer, Spinner, Textarea } from './ui';
import { DueDate, PriorityBadge, ReviewNote, StatusBadge, StatusSelect, TaskActions } from './TaskBits';

const Detail = ({ icon: Icon, label, children }) => (
  <div className="flex items-center gap-3 py-2">
    <span className="flex w-28 shrink-0 items-center gap-2 text-sm text-slate-500">
      <Icon className="h-4 w-4" />
      {label}
    </span>
    <div className="min-w-0 flex-1 text-sm text-slate-900">{children}</div>
  </div>
);

const TaskDrawer = ({ taskId, onClose, onEdit, onChanged, refreshKey }) => {
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [comment, setComment] = useState('');
  const [posting, setPosting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!taskId) return setTask(null);
    let alive = true;
    tasksApi
      .get(taskId)
      .then((r) => alive && setTask(r.task))
      .catch((e) => {
        toast.error(e.message);
        onClose();
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId, refreshKey]);

  const changeStatus = async (status) => {
    try {
      const r = await tasksApi.setStatus(task._id, status);
      setTask(r.task);
      onChanged();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const postComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setPosting(true);
    try {
      const r = await tasksApi.comment(task._id, comment.trim());
      setTask(r.task);
      setComment('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPosting(false);
    }
  };

  const removeComment = async (commentId) => {
    try {
      const r = await tasksApi.deleteComment(task._id, commentId);
      setTask(r.task);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await tasksApi.remove(task._id);
      toast.success('Task deleted');
      setConfirmDelete(false);
      onClose();
      onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Drawer open={!!taskId} onClose={onClose}>
      {!task ? (
        <div className="flex flex-1 items-center justify-center">
          <Spinner className="h-7 w-7" />
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-6 py-3">
            {canReviewTask(task, user) ? <StatusSelect value={task.status} onChange={changeStatus} /> : <StatusBadge status={task.status} />}
            <div className="flex items-center gap-1">
              {canReviewTask(task, user) && (
                <>
                  <Button variant="ghost" size="sm" icon={Pencil} onClick={() => onEdit(task)}>
                    Edit
                  </Button>
                  <Button variant="danger-ghost" size="icon-sm" onClick={() => setConfirmDelete(true)} aria-label="Delete task">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              )}
              <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="scrollbar-thin flex-1 overflow-y-auto px-6 py-5">
            <h2 className="text-xl font-semibold text-slate-900">{task.title}</h2>
            <p className="mt-1 text-xs text-slate-500">
              {task.createdBy ? `Assigned by ${task.createdBy._id === user._id ? 'you' : task.createdBy.name}` : 'Created'} {fromNow(task.createdAt)}
            </p>

            <ReviewNote task={task} className="mt-4" />
            {task.status === 'done' && task.reviewedBy && (
              <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                Approved by {task.reviewedBy.name} {fromNow(task.reviewedAt)}
              </p>
            )}
            <TaskActions task={task} size="md" className="mt-4" />

            <div className="mt-5 divide-y divide-slate-100 rounded-lg border border-slate-200 px-4">
              <Detail icon={FolderKanban} label="Project">
                {task.projectId ? (
                  <Link to={`/projects/${task.projectId._id}`} onClick={onClose} className="inline-flex items-center gap-2 font-medium hover:text-indigo-600">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: task.projectId.color }} />
                    {task.projectId.title}
                  </Link>
                ) : (
                  '—'
                )}
              </Detail>
              <Detail icon={User} label="Assignee">
                {task.assignedTo ? (
                  <span className="inline-flex items-center gap-2">
                    <Avatar user={task.assignedTo} size="xs" />
                    {task.assignedTo.name}
                  </span>
                ) : (
                  'Unassigned'
                )}
              </Detail>
              <Detail icon={Flag} label="Priority">
                <PriorityBadge priority={task.priority} />
              </Detail>
              <Detail icon={CalendarDays} label="Due date">
                {task.deadline ? (
                  <span className="inline-flex items-center gap-2">
                    {fmtDate(task.deadline, 'EEE, MMM d, yyyy')}
                    <DueDate task={task} />
                  </span>
                ) : (
                  <span className="text-slate-400">No due date</span>
                )}
              </Detail>
            </div>

            <h3 className="mb-2 mt-6 text-sm font-semibold text-slate-900">Description</h3>
            {task.description ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{task.description}</p>
            ) : canReviewTask(task, user) ? (
              <button onClick={() => onEdit(task)} className="text-sm text-slate-400 hover:text-indigo-600">
                Add a description…
              </button>
            ) : (
              <p className="text-sm text-slate-400">No description.</p>
            )}

            <h3 className="mb-3 mt-8 text-sm font-semibold text-slate-900">Comments ({task.comments.length})</h3>
            <div className="space-y-4">
              {task.comments.length === 0 && <p className="text-sm text-slate-400">No comments yet. Start the conversation.</p>}
              {task.comments.map((c) => (
                <div key={c._id} className="group flex gap-3">
                  <Avatar user={c.createdBy} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900">{c.createdBy?.name || 'Deleted user'}</span>
                      <span className="text-xs text-slate-400">{fromNow(c.createdAt)}</span>
                      {c.createdBy?._id === user._id && (
                        <button
                          onClick={() => removeComment(c._id)}
                          className="ml-auto text-xs text-slate-400 opacity-0 transition hover:text-rose-600 group-hover:opacity-100"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                    <p className="mt-0.5 whitespace-pre-wrap text-sm text-slate-700">{c.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={postComment} className="flex items-end gap-2 border-t border-slate-100 px-6 py-4">
            <Avatar user={user} size="sm" className="mb-1" />
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) postComment(e);
              }}
              placeholder="Write a comment… (Ctrl+Enter to send)"
              className="min-h-[40px] flex-1"
              rows={1}
            />
            <Button type="submit" size="icon" loading={posting} disabled={!comment.trim()} aria-label="Send comment">
              {!posting && <Send className="h-4 w-4" />}
            </Button>
          </form>

          <ConfirmDialog
            open={confirmDelete}
            title="Delete this task?"
            message={`"${task.title}" and its comments will be permanently deleted.`}
            onCancel={() => setConfirmDelete(false)}
            onConfirm={remove}
            loading={deleting}
          />
        </>
      )}
    </Drawer>
  );
};

export default TaskDrawer;
