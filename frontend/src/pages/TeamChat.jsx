import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import ProjectChat from '../components/ProjectChat';
import { Button, Card, EmptyState, PageHeader, PageLoader, Select } from '../components/ui';
import { useWorkspace } from '../context/WorkspaceContext';

const TeamChat = () => {
  const { projects, projectsLoading, projectsError } = useWorkspace();
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const selectedProject = projects.find((project) => project._id === selectedProjectId) || projects[0];

  if (projectsLoading) return <PageLoader />;
  if (projectsError) {
    return (
      <EmptyState
        icon={MessageCircle}
        title="Couldn't load team chats"
        description={projectsError.message}
        action={
          <Link to="/projects">
            <Button variant="secondary">Go to projects</Button>
          </Link>
        }
      />
    );
  }

  return (
    <>
      <PageHeader title="Team chat" description="Talk with your project team and start a video call." />
      {selectedProject ? (
        <>
          <Card className="mb-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <label htmlFor="chat-project" className="mb-1 block text-sm font-medium text-slate-700">
                Choose a project
              </label>
              <Select
                id="chat-project"
                value={selectedProject._id}
                onChange={(event) => setSelectedProjectId(event.target.value)}
                className="sm:max-w-sm"
              >
                {projects.map((project) => (
                  <option key={project._id} value={project._id}>{project.title}</option>
                ))}
              </Select>
            </div>
            <p className="text-xs text-slate-500">Only members of this project can read and send messages.</p>
          </Card>
          <ProjectChat key={selectedProject._id} project={selectedProject} />
        </>
      ) : (
        <Card>
          <EmptyState
            icon={MessageCircle}
            title="No team chats yet"
            description="Join a project to chat with its members and start a video call."
            action={
              <Link to="/projects">
                <Button variant="secondary">View projects</Button>
              </Link>
            }
          />
        </Card>
      )}
    </>
  );
};

export default TeamChat;
