import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { MessageCircle, Send, Video } from 'lucide-react';
import { projectsApi } from '../lib/api';
import { Avatar, Button, Card, Textarea } from './ui';

const ProjectChat = ({ project }) => {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState('');
  const messagesContainerRef = useRef(null);
  const shouldScrollRef = useRef(true);

  useEffect(() => {
    let active = true;
    const loadMessages = async () => {
      try {
        const result = await projectsApi.messages(project._id);
        if (active) {
          const container = messagesContainerRef.current;
          shouldScrollRef.current =
            !container || container.scrollHeight - container.scrollTop - container.clientHeight < 80;
          setMessages(result.messages);
          setLoadError('');
        }
      } catch (error) {
        if (active) setLoadError(error.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadMessages();
    const interval = window.setInterval(loadMessages, 5000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [project._id]);

  useEffect(() => {
    if (!shouldScrollRef.current) return;
    const container = messagesContainerRef.current;
    container?.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    shouldScrollRef.current = false;
  }, [messages]);

  const send = async (event) => {
    event.preventDefault();
    const messageText = text.trim();
    if (!messageText) return;
    setSending(true);
    try {
      const result = await projectsApi.sendMessage(project._id, messageText);
      const container = messagesContainerRef.current;
      shouldScrollRef.current =
        !container || container.scrollHeight - container.scrollTop - container.clientHeight < 80;
      setMessages((current) => [...current, result.message]);
      setText('');
      setLoadError('');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSending(false);
    }
  };

  const startCall = async () => {
    const callWindow = window.open('about:blank', '_blank');
    if (!callWindow) {
      toast.error('Allow pop-ups to start the video call');
      return;
    }
    callWindow.opener = null;
    try {
      const result = await projectsApi.meetingRoom(project._id);
      callWindow.location.href = result.url;
    } catch (error) {
      callWindow.close();
      toast.error(error.message);
    }
  };

  return (
    <Card className="flex h-[min(72vh,720px)] min-h-[480px] flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-indigo-600" />
          <div>
            <h2 className="font-semibold text-slate-900">Project chat</h2>
            <p className="text-xs text-slate-500">Discuss project work with your team</p>
          </div>
        </div>
        <Button variant="secondary" icon={Video} onClick={startCall}>
          Start video call
        </Button>
      </div>

      <p className="border-b border-slate-100 bg-amber-50 px-5 py-2 text-xs text-amber-800">
        Video calls open in Jitsi Meet. Anyone with the call link may be able to join.
      </p>

      <div ref={messagesContainerRef} className="scrollbar-thin min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {loadError && (
          <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            Could not load chat: {loadError}
          </div>
        )}
        {loading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading project chat...</p>
        ) : messages.length === 0 ? (
          <div className="py-12 text-center">
            <MessageCircle className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-medium text-slate-700">Start the conversation</p>
            <p className="mt-1 text-xs text-slate-500">Ask a question or share a project update with your team.</p>
          </div>
        ) : (
          messages.map((message) => (
            <div key={message._id} className="flex items-start gap-3">
              <Avatar user={message.senderId} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-sm font-medium text-slate-900">{message.senderId?.name || 'Team member'}</span>
                  <time className="text-xs text-slate-400" dateTime={message.createdAt}>
                    {new Date(message.createdAt).toLocaleString()}
                  </time>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">{message.text}</p>
              </div>
            </div>
          ))
        )}
      </div>

      <form onSubmit={send} className="border-t border-slate-100 p-4">
        <label className="sr-only" htmlFor="project-message">Message your project team</label>
        <div className="flex items-end gap-2">
          <Textarea
            id="project-message"
            rows={2}
            maxLength={2000}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Write a message to your project team..."
            className="min-h-[60px]"
          />
          <Button type="submit" icon={Send} loading={sending} disabled={!text.trim()} aria-label="Send message">
            Send
          </Button>
        </div>
        <p className="mt-1 text-right text-xs text-slate-400">{text.length}/2000</p>
      </form>
    </Card>
  );
};

export default ProjectChat;
