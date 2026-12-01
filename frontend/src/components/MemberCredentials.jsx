import toast from 'react-hot-toast';
import { CheckCircle2, Copy } from 'lucide-react';
import { Button } from './ui';

// Shown once after a team leader adds a member: the login details to send them
const MemberCredentials = ({ user, password, projectTitle }) => {
  const message = [
    `Hi ${user.name.split(' ')[0]}, you've been added to ${projectTitle ? `the "${projectTitle}" team` : 'my team'} on TaskFlow.`,
    `Sign in at ${window.location.origin}/login to see your tasks, chat with the project team, and join video calls.`,
    `Email: ${user.email}`,
    `Password: ${password}`,
  ].join('\n');

  const copy = () =>
    navigator.clipboard
      .writeText(message)
      .then(() => toast.success('Copied - paste it in WhatsApp, email or Slack'))
      .catch(() => toast.error('Could not copy, please select the text manually'));

  return (
    <div>
      <div className="flex items-center gap-3 rounded-lg bg-emerald-50 p-3">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
        <p className="text-sm text-emerald-800">
          <span className="font-medium">{user.name}</span> was added. They'll have their own dashboard, project chat, and team video calls.
        </p>
      </div>
      <p className="mb-2 mt-4 text-sm font-medium text-slate-700">Send them their login details:</p>
      <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">{message}</pre>
      <Button variant="secondary" icon={Copy} className="mt-3 w-full" onClick={copy}>
        Copy message
      </Button>
      <p className="mt-3 text-xs text-slate-500">This password is shown only once. They can change it in their Profile.</p>
    </div>
  );
};

export default MemberCredentials;
