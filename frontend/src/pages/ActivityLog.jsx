import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import activityLogService from '../services/activityLogService';
import projectService from '../services/projectService';
import { 
  Activity, 
  Clock, 
  Filter,
  FolderPlus,
  CheckSquare,
  User,
  Calendar,
  Search
} from 'lucide-react';
import toast from 'react-hot-toast';

const ActivityLog = () => {
  const { user } = useAuth();
  const [activities, setActivities] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchProjects();
    fetchActivities();
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      const response = await projectService.getUserProjects();
      if (response.success) {
        setProjects(response.projects);
      }
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    }
  };

  const fetchActivities = async () => {
    try {
      setLoading(true);
      let allActivities = [];

      if (selectedProject === 'all') {
        // Fetch activities for all projects
        for (const project of projects) {
          try {
            const response = await activityLogService.getProjectActivityLogs(project._id);
            if (response.success) {
              allActivities.push(...response.logs.map(log => ({
                ...log,
                projectTitle: project.title
              })));
            }
          } catch (error) {
            console.error(`Failed to fetch activities for project ${project._id}`);
          }
        }
      } else {
        // Fetch activities for specific project
        const response = await activityLogService.getProjectActivityLogs(selectedProject);
        if (response.success) {
          const project = projects.find(p => p._id === selectedProject);
          allActivities = response.logs.map(log => ({
            ...log,
            projectTitle: project?.title || 'Unknown Project'
          }));
        }
      }

      // Sort by timestamp (most recent first)
      allActivities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setActivities(allActivities);

    } catch (error) {
      console.error('Failed to fetch activities:', error);
      toast.error('Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (action) => {
    switch (action.toLowerCase()) {
      case 'create':
      case 'created':
        return <FolderPlus className="w-4 h-4 text-green-600" />;
      case 'update':
      case 'updated':
        return <CheckSquare className="w-4 h-4 text-blue-600" />;
      case 'delete':
      case 'deleted':
        return <User className="w-4 h-4 text-red-600" />;
      case 'assign':
      case 'assigned':
        return <User className="w-4 h-4 text-purple-600" />;
      case 'complete':
      case 'completed':
        return <CheckSquare className="w-4 h-4 text-green-600" />;
      default:
        return <Activity className="w-4 h-4 text-gray-600" />;
    }
  };

  const getActivityColor = (action) => {
    switch (action.toLowerCase()) {
      case 'create':
      case 'created':
        return 'bg-green-100 text-green-800';
      case 'update':
      case 'updated':
        return 'bg-blue-100 text-blue-800';
      case 'delete':
      case 'deleted':
        return 'bg-red-100 text-red-800';
      case 'assign':
      case 'assigned':
        return 'bg-purple-100 text-purple-800';
      case 'complete':
      case 'completed':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) {
      return `${diffInSeconds} seconds ago`;
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  };

  const filteredActivities = activities.filter(activity => {
    const matchesSearch = activity.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         activity.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         activity.projectTitle?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = filterType === 'all' || activity.action?.toLowerCase().includes(filterType.toLowerCase());
    
    return matchesSearch && matchesType;
  });

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      
      <div className="flex-1 overflow-auto">
        {/* Header */}
        <div className="bg-white shadow-sm border-b border-gray-200 p-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <Activity className="w-8 h-8 mr-3 text-blue-600" />
                Activity Log
              </h1>
              <p className="text-gray-600 mt-1">Track all project and task activities</p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Filters */}
          <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Search Activities
                </label>
                <div className="relative">
                  <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search activities..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Filter by Project
                </label>
                <select
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Projects</option>
                  {projects.map((project) => (
                    <option key={project._id} value={project._id}>
                      {project.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Filter by Action
                </label>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Actions</option>
                  <option value="create">Created</option>
                  <option value="update">Updated</option>
                  <option value="delete">Deleted</option>
                  <option value="assign">Assigned</option>
                  <option value="complete">Completed</option>
                </select>
              </div>
            </div>
          </div>

          {/* Activity Timeline */}
          <div className="bg-white rounded-lg shadow-md border border-gray-200">
            {loading ? (
              <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {filteredActivities.length === 0 ? (
                  <div className="p-8 text-center">
                    <Activity className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500">No activities found</p>
                    <p className="text-sm text-gray-400 mt-1">
                      Try adjusting your search or filter criteria
                    </p>
                  </div>
                ) : (
                  filteredActivities.map((activity, index) => (
                    <div key={activity._id || index} className="p-6 hover:bg-gray-50 transition-colors">
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                            {getActivityIcon(activity.action)}
                          </div>
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-3">
                              <h4 className="text-sm font-medium text-gray-900">
                                {activity.user?.name || 'Unknown User'}
                              </h4>
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getActivityColor(activity.action)}`}>
                                {activity.action}
                              </span>
                            </div>
                            <div className="flex items-center text-sm text-gray-500">
                              <Clock className="w-4 h-4 mr-1" />
                              {formatTimestamp(activity.timestamp)}
                            </div>
                          </div>
                          
                          <p className="text-sm text-gray-700 mb-2">
                            {activity.description}
                          </p>
                          
                          <div className="flex items-center space-x-4 text-xs text-gray-500">
                            {activity.projectTitle && (
                              <div className="flex items-center">
                                <FolderPlus className="w-3 h-3 mr-1" />
                                Project: {activity.projectTitle}
                              </div>
                            )}
                            {activity.taskId && (
                              <div className="flex items-center">
                                <CheckSquare className="w-3 h-3 mr-1" />
                                Task ID: {activity.taskId}
                              </div>
                            )}
                            {activity.timestamp && (
                              <div className="flex items-center">
                                <Calendar className="w-3 h-3 mr-1" />
                                {new Date(activity.timestamp).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ActivityLog;