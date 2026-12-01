import { useState } from 'react';
import { MessageSquare, Plus } from 'lucide-react';
import { TASK_STATUS, TASK_STATUS_ORDER } from '../lib/constants';
import { Avatar, cx } from './ui';
import { DueDate, PriorityBadge, ProjectDot } from './TaskBits';

const KanbanCard = ({ task, onOpen, showProject, onDragStart, dragging }) => (
  <div
    draggable
    onDragStart={(e) => {
      e.dataTransfer.setData('text/plain', task._id);
      e.dataTransfer.effectAllowed = 'move';
      onDragStart(task._id);
    }}
    onDragEnd={() => onDragStart(null)}
    onClick={() => onOpen(task._id)}
    className={cx(
      'cursor-grab rounded-lg border border-slate-200 bg-white p-3 shadow-card transition hover:border-slate-300 hover:shadow-md active:cursor-grabbing',
      dragging && 'opacity-40'
    )}
  >
    {showProject && <ProjectDot project={task.projectId} className="mb-1.5" />}
    <p className={cx('text-sm font-medium', task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-900')}>{task.title}</p>
    {task.description && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{task.description}</p>}
    <div className="mt-3 flex items-center justify-between gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <PriorityBadge priority={task.priority} />
        <DueDate task={task} />
        {task.comments?.length > 0 && (
          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
            <MessageSquare className="h-3.5 w-3.5" />
            {task.comments.length}
          </span>
        )}
      </div>
      {task.assignedTo && <Avatar user={task.assignedTo} size="xs" />}
    </div>
  </div>
);

// Drag cards between columns to change status. onMove(task, newStatus) is called on drop.
const KanbanBoard = ({ tasks, onMove, onOpen, onAdd, showProject = true }) => {
  const [draggingId, setDraggingId] = useState(null);
  const [overColumn, setOverColumn] = useState(null);

  const drop = (status) => (e) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggingId;
    const task = tasks.find((t) => t._id === id);
    setOverColumn(null);
    setDraggingId(null);
    if (task && task.status !== status) onMove(task, status);
  };

  return (
    <div className="scrollbar-thin -mx-4 flex gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
      {TASK_STATUS_ORDER.map((status) => {
        const column = tasks.filter((t) => t.status === status);
        const meta = TASK_STATUS[status];
        return (
          <section
            key={status}
            onDragOver={(e) => {
              e.preventDefault();
              setOverColumn(status);
            }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOverColumn(null)}
            onDrop={drop(status)}
            className={cx(
              'flex min-h-[420px] w-[300px] shrink-0 flex-col rounded-xl border-2 bg-slate-100/70 p-3 transition md:w-auto md:flex-1',
              overColumn === status ? 'border-dashed border-indigo-400 bg-indigo-50/60' : 'border-transparent'
            )}
          >
            <header className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={cx('h-2 w-2 rounded-full', meta.dot)} />
                <h3 className="text-sm font-semibold text-slate-700">{meta.label}</h3>
                <span className="rounded-full bg-white px-2 text-xs font-medium text-slate-500">{column.length}</span>
              </div>
              {onAdd && (
                <button onClick={() => onAdd(status)} className="rounded-md p-1 text-slate-400 transition hover:bg-white hover:text-slate-700" aria-label={`Add task to ${meta.label}`}>
                  <Plus className="h-4 w-4" />
                </button>
              )}
            </header>
            <div className="flex flex-1 flex-col gap-2.5">
              {column.map((t) => (
                <KanbanCard key={t._id} task={t} onOpen={onOpen} showProject={showProject} onDragStart={setDraggingId} dragging={draggingId === t._id} />
              ))}
              {column.length === 0 && (
                <div className="flex flex-1 items-center justify-center rounded-lg border-2 border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                  Drop tasks here
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
};

export default KanbanBoard;
