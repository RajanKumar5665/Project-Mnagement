import { CalendarDays, Check, CheckCircle2, Hourglass, MessageSquare, MessageSquareWarning, Play, Send, Undo2 } from 'lucide-react';
import { PRIORITY, PROJECT_STATUS, TASK_STATUS, TASK_STATUS_ORDER, canReviewTask, dueInfo } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { Avatar, Badge, Button, cx } from './ui';

export const StatusBadge = ({ status }) => {
  const s = TASK_STATUS[status] || TASK_STATUS.pending;
  return (
    <Badge className={s.badge} dot={s.dot}>
      {s.label}
    </Badge>
  );
};

export const PriorityBadge = ({ priority }) => {
  const p = PRIORITY[priority] || PRIORITY.medium;
  return <Badge className={p.badge}>{p.label}</Badge>;
};

export const ProjectStatusBadge = ({ status }) => {
  const s = PROJECT_STATUS[status] || PROJECT_STATUS['not started'];
  return <Badge className={s.badge}>{s.label}</Badge>;
};

export const DueDate = ({ task, className }) => {
  const info = dueInfo(task);
  if (!info) return null;
  return (
    <span className={cx('inline-flex items-center gap-1 text-xs', info.tone, className)}>
      <CalendarDays className="h-3.5 w-3.5" />
      {info.text}
    </span>
  );
};

// Full status dropdown - for team leaders only
export const StatusSelect = ({ value, onChange, className }) => (
  <select
    value={value}
    onClick={(e) => e.stopPropagation()}
    onChange={(e) => onChange(e.target.value)}
    className={cx(
      'cursor-pointer rounded-full border-0 py-0.5 pl-2.5 pr-7 text-xs font-medium ring-1 ring-inset focus:ring-2 focus:ring-indigo-500',
      TASK_STATUS[value]?.badge,
      className
    )}
  >
    {TASK_STATUS_ORDER.map((s) => (
      <option key={s} value={s}>
        {TASK_STATUS[s].label}
      </option>
    ))}
  </select>
);

// Round "complete" checkbox used by team leaders in task lists
export const DoneToggle = ({ done, onToggle }) => (
  <button
    onClick={(e) => {
      e.stopPropagation();
      onToggle();
    }}
    aria-label={done ? 'Mark as not done' : 'Mark as done'}
    title={done ? 'Mark as not done' : 'Mark as done'}
    className={cx(
      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition',
      done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 text-transparent hover:border-emerald-500 hover:text-emerald-500'
    )}
  >
    <Check className="h-3 w-3" strokeWidth={3} />
  </button>
);

export const ProjectDot = ({ project, className }) =>
  project ? (
    <span className={cx('inline-flex min-w-0 items-center gap-1.5 text-xs text-slate-500', className)}>
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: project.color || '#6366f1' }} />
      <span className="truncate">{project.title}</span>
    </span>
  ) : null;

// Feedback from the team leader when they asked for changes
export const ReviewNote = ({ task, className }) =>
  task.reviewNote && task.status !== 'done' ? (
    <div className={cx('flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900', className)}>
      <MessageSquareWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <div>
        <span className="font-medium">Changes requested{task.reviewedBy ? ` by ${task.reviewedBy.name}` : ''}: </span>
        {task.reviewNote}
      </div>
    </div>
  ) : null;

/*
 * The next step for this task, for whoever is looking at it:
 *   member (assignee): Start -> Submit for review -> (waiting) -> Approved
 *   team leader:       Approve / Request changes when the task is in review
 */
export const TaskActions = ({ task, size = 'sm', className }) => {
  const { user } = useAuth();
  const { setTaskStatus, approveTask, requestChanges } = useWorkspace();
  const stop = (fn) => (e) => {
    e.stopPropagation();
    fn();
  };
  const isAssignee = task.assignedTo?._id === user._id;
  const reviewer = canReviewTask(task, user);

  if (reviewer && task.status === 'review') {
    return (
      <div className={cx('flex flex-wrap gap-2', className)}>
        <Button size={size} icon={CheckCircle2} className="bg-emerald-600 hover:bg-emerald-700" onClick={stop(() => approveTask(task))}>
          Approve
        </Button>
        <Button size={size} variant="secondary" icon={Undo2} onClick={stop(() => requestChanges(task))}>
          Request changes
        </Button>
      </div>
    );
  }
  if (!isAssignee || reviewer) return null;

  if (task.status === 'pending')
    return (
      <Button size={size} variant="secondary" icon={Play} className={className} onClick={stop(() => setTaskStatus(task, 'in-progress'))}>
        Start
      </Button>
    );
  if (task.status === 'in-progress')
    return (
      <Button size={size} icon={Send} className={className} onClick={stop(() => setTaskStatus(task, 'review'))}>
        Submit for review
      </Button>
    );
  if (task.status === 'review')
    return (
      <span className={cx('inline-flex items-center gap-1.5 text-xs font-medium text-violet-700', className)}>
        <Hourglass className="h-3.5 w-3.5" /> Waiting for review
      </span>
    );
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700', className)}>
      <CheckCircle2 className="h-3.5 w-3.5" /> Approved
    </span>
  );
};

// Compact task row for lists (dashboard, project page, calendar)
export const TaskRow = ({ task, onOpen, onStatus, showProject = true }) => {
  const { user } = useAuth();
  const lead = canReviewTask(task, user);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(task._id)}
      onKeyDown={(e) => e.key === 'Enter' && onOpen(task._id)}
      className="group flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-slate-50"
    >
      {lead ? (
        <DoneToggle done={task.status === 'done'} onToggle={() => onStatus(task, task.status === 'done' ? 'pending' : 'done')} />
      ) : (
        <span className={cx('h-2.5 w-2.5 shrink-0 rounded-full', TASK_STATUS[task.status]?.dot)} title={TASK_STATUS[task.status]?.label} />
      )}
      <div className="min-w-0 flex-1">
        <p className={cx('truncate text-sm font-medium', task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-900')}>{task.title}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          {showProject && <ProjectDot project={task.projectId} />}
          <DueDate task={task} />
          {task.reviewNote && task.status === 'in-progress' && <span className="text-xs font-medium text-amber-700">Changes requested</span>}
          {task.comments?.length > 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <MessageSquare className="h-3.5 w-3.5" />
              {task.comments.length}
            </span>
          )}
        </div>
      </div>
      {lead ? (
        <>
          {task.status === 'review' ? <TaskActions task={task} /> : <StatusBadge status={task.status} />}
          {task.assignedTo && <Avatar user={task.assignedTo} size="sm" />}
        </>
      ) : (
        <>
          <PriorityBadge priority={task.priority} />
          <TaskActions task={task} />
        </>
      )}
    </div>
  );
};
