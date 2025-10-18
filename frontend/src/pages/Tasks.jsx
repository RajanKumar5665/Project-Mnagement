import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import taskService from '../services/taskService';
import projectService from '../services/projectService';
import userService from '../services/userService';
import toast from 'react-hot-toast';
import { 
  Plus, 
  Search, 
  Filter, 
  Calendar, 
  User, 
  Clock, 
  CheckCircle,
  AlertTriangle,
  Circle,
  MoreVertical,
  Edit,
  Trash2
} from 'lucide-react';
import Sidebar from '../components/Sidebar';

const Tasks = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterAssignment, setFilterAssignment] = useState('all'); // all, assigned-to-me, assigned-by-me
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    projectId: '',
    assignedTo: '',
    status: 'pending',
    priority: 'medium',
    deadline: ''
  });

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (projects.length > 0) {
      fetchAllTasks();
      fetchUsers(); // Fetch users after projects are loaded
    }
  }, [projects]);

  const fetchProjects = async () => {
    try {
      const response = await projectService.getUserProjects();
      if (response.success) {
        setProjects(response.projects);
      }
    } catch (error) {
      toast.error('Failed to fetch projects');
    }
  };

  const fetchUsers = async () => {
    try {
      // Try to get all users (admin only)
      const response = await userService.getAllUsers();
      if (response.success) {
        console.log(`Admin: Loaded ${response.users.length} users for assignment`);
        setUsers(response.users || []);
        return;
      }
    } catch (error) {
      console.log('Non-admin user: Will use project members only');
    }
    
    // For non-admin users, collect users from project members
    const projectMembers = new Set();
    
    if (projects && projects.length > 0) {
      projects.forEach(project => {
        if (project.members && Array.isArray(project.members)) {
          project.members.forEach(member => {
            if (member && member._id) {
              projectMembers.add(JSON.stringify(member));
            }
          });
        }
        // Add project creator
        if (project.createdBy && project.createdBy._id) {
          projectMembers.add(JSON.stringify(project.createdBy));
        }
      });
    }
    
    // Convert back to array
    const uniqueUsers = Array.from(projectMembers).map(memberStr => JSON.parse(memberStr));
    
    // Always ensure current user is included
    if (user && user._id) {
      const currentUserExists = uniqueUsers.some(u => u._id === user._id);
      if (!currentUserExists) {
        uniqueUsers.push({ _id: user._id, name: user.name, email: user.email });
      }
    }
    
    setUsers(uniqueUsers);
  };

  const fetchAllTasks = async () => {
    try {
      setLoading(true);
      const allTasks = [];
      const taskIds = new Set(); // To avoid duplicate tasks
      
      // First, get tasks from projects the user is part of
      for (const project of projects) {
        try {
          const response = await taskService.getProjectTasks(project._id);
          if (response.success) {
            const tasksWithProject = response.tasks.map(task => ({
              ...task,
              project: project
            }));
            
            // Add to set and array
            tasksWithProject.forEach(task => {
              if (!taskIds.has(task._id)) {
                taskIds.add(task._id);
                allTasks.push(task);
              }
            });
          }
        } catch (error) {
          console.error(`Failed to fetch tasks for project ${project._id}`);
        }
      }
      
      // Then, get tasks specifically assigned to me (even if not in project)
      try {
        const myTasksResponse = await taskService.getMyTasks();
        if (myTasksResponse.success) {
          const myTasks = myTasksResponse.tasks.map(task => ({
            ...task,
            project: task.projectId // This comes populated from backend
          }));
          
          // Add only new tasks that aren't already in the list
          myTasks.forEach(task => {
            if (!taskIds.has(task._id)) {
              taskIds.add(task._id);
              allTasks.push(task);
            }
          });
        }
      } catch (error) {
        console.error('Failed to fetch my assigned tasks:', error);
      }
      
      setTasks(allTasks);
      console.log(`Loaded ${allTasks.length} total tasks (project tasks + assigned tasks)`);
    } catch (error) {
      toast.error('Failed to fetch tasks');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.assignedTo) {
      toast.error('Please select a user to assign the task to');
      return;
    }
    
    try {
      const response = await taskService.createTask(formData);
      if (response.success) {
        toast.success('Task created successfully!');
        setShowCreateModal(false);
        setFormData({
          title: '',
          description: '',
          projectId: '',
          assignedTo: '',
          status: 'pending',
          priority: 'medium',
          deadline: ''
        });
        fetchAllTasks();
      }
    } catch (error) {
      toast.error(error.message || 'Failed to create task');
    }
  };

  const handleUpdateTaskStatus = async (taskId, newStatus) => {
    try {
      await taskService.updateTaskStatus(taskId, newStatus);
      toast.success('Task status updated!');
      fetchAllTasks();
    } catch (error) {
      toast.error('Failed to update task status');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await taskService.deleteTask(taskId);
        toast.success('Task deleted successfully!');
        fetchAllTasks();
      } catch (error) {
        toast.error('Failed to delete task');
      }
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'done':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'in-progress':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      default:
        return <Circle className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'done':
        return 'bg-green-100 text-green-800';
      case 'in-progress':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'high':
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'medium':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-green-500" />;
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-green-100 text-green-800';
    }
  };

  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         task.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || task.status === filterStatus;
    const matchesPriority = filterPriority === 'all' || task.priority === filterPriority;
    
    // Assignment filter
    let matchesAssignment = true;
    if (filterAssignment === 'assigned-to-me') {
      matchesAssignment = task.assignedTo?._id === user._id;
    } else if (filterAssignment === 'assigned-by-me') {
      // This would require tracking who created the task - for now just show all
      matchesAssignment = true;
    }
    
    return matchesSearch && matchesStatus && matchesPriority && matchesAssignment;
  });

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white shadow-sm border-b border-gray-200 p-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
              <p className="text-gray-600 mt-1">Manage your tasks and track progress</p>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span>New Task</span>
            </button>
          </div>
          
          {/* Search and Filters */}
          <div className="mt-6 flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div className="flex gap-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="done">Done</option>
              </select>
              
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Priority</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
              
              <select
                value={filterAssignment}
                onChange={(e) => setFilterAssignment(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Tasks</option>
                <option value="assigned-to-me">Assigned to Me</option>
              </select>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-auto p-6">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-24 h-24 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-medium text-gray-900 mb-2">No tasks found</h3>
              <p className="text-gray-500 mb-6">Create your first task to get started</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors"
              >
                Create Task
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredTasks.map((task) => (
                <div key={task._id} className="bg-white rounded-lg shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          {task.title}
                        </h3>
                        <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                          {task.description || 'No description provided'}
                        </p>
                        <p className="text-xs text-blue-600 font-medium">
                          {task.project?.title}
                        </p>
                      </div>
                      <div className="relative">
                        <button className="p-1 hover:bg-gray-100 rounded">
                          <MoreVertical className="w-5 h-5 text-gray-400" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(task.status)}
                        <select
                          value={task.status}
                          onChange={(e) => handleUpdateTaskStatus(task._id, e.target.value)}
                          className={`text-xs font-semibold rounded-full px-2 py-1 border-none capitalize ${getStatusColor(task.status)}`}
                        >
                          <option value="pending">Pending</option>
                          <option value="in-progress">In Progress</option>
                          <option value="done">Done</option>
                        </select>
                      </div>
                      
                      <div className="flex items-center space-x-1">
                        {getPriorityIcon(task.priority)}
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full capitalize ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm text-gray-500 mb-4">
                      <div className="flex items-center">
                        <User className="w-4 h-4 mr-2" />
                        Assigned to: {task.assignedTo?.name || 'Unassigned'}
                        {task.assignedTo?._id === user._id && (
                          <span className="ml-2 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                            Assigned to me
                          </span>
                        )}
                      </div>
                      
                      {task.deadline && (
                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 mr-2" />
                          Due: {new Date(task.deadline).toLocaleDateString()}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                      <div className="text-xs text-gray-500">
                        Created {new Date(task.createdAt).toLocaleDateString()}
                      </div>
                      <div className="flex space-x-2">
                        <button
                          className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
                          title="Edit Task"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {(user.role === 'admin' || task.assignedTo?._id === user._id) && (
                          <button
                            onClick={() => handleDeleteTask(task._id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Task"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Task Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6 max-h-screen overflow-y-auto">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Create New Task</h2>
            
            <form onSubmit={handleCreateTask}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Task Title
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter task title"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter task description"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Project
                </label>
                <select
                  required
                  value={formData.projectId}
                  onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select a project</option>
                  {projects.map((project) => (
                    <option key={project._id} value={project._id}>
                      {project.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Assign To {user?.role === 'admin' && <span className="text-xs text-blue-600">(All Users)</span>}
                </label>
                <select
                  required
                  value={formData.assignedTo}
                  onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select a user</option>
                  {users.map((userOption) => (
                    <option key={userOption._id} value={userOption._id}>
                      {userOption.name} ({userOption.email}) - {userOption.role || 'member'}
                    </option>
                  ))}
                  {/* Always show current user as an option */}
                  {user && !users.some(u => u._id === user._id) && (
                    <option value={user._id}>
                      {user.name} (Myself)
                    </option>
                  )}
                  {/* Show current user if users list is empty (non-admin users) */}
                  {users.length === 0 && user && (
                    <option value={user._id}>
                      {user.name} (Myself)
                    </option>
                  )}
                </select>
                {/* Debug info - remove in production */}
                {process.env.NODE_ENV === 'development' && (
                  <div className="text-xs text-gray-500 mt-1">
                    Debug: Found {users.length} users, Your role: {user?.role}, Current user: {user?.name}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="pending">Pending</option>
                    <option value="in-progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Deadline (Optional)
                </label>
                <input
                  type="date"
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tasks;