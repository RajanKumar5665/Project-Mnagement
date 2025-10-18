import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import projectService from '../services/projectService';
import taskService from '../services/taskService';
import { 
  FolderPlus, 
  CheckSquare, 
  Clock, 
  TrendingUp,
  Calendar,
  Users,
  Activity,
  BarChart3,
  AlertCircle,
  Target,
  Zap
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';
import Sidebar from '../components/Sidebar';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0
  });
  const [recentProjects, setRecentProjects] = useState([]);
  const [recentTasks, setRecentTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch projects
      const projectsResponse = await projectService.getUserProjects();
      let projects = [];
      if (projectsResponse.success) {
        projects = projectsResponse.projects;
        setRecentProjects(projects.slice(0, 3)); // Get recent 3 projects
      }

      // Fetch tasks from all projects
      let allTasks = [];
      for (const project of projects) {
        try {
          const tasksResponse = await taskService.getProjectTasks(project._id);
          if (tasksResponse.success) {
            allTasks.push(...tasksResponse.tasks);
          }
        } catch (error) {
          console.error(`Failed to fetch tasks for project ${project._id}`);
        }
      }

      // Calculate stats
      const completedTasks = allTasks.filter(task => task.status === 'done');
      const pendingTasks = allTasks.filter(task => task.status === 'pending');
      
      setStats({
        totalProjects: projects.length,
        totalTasks: allTasks.length,
        completedTasks: completedTasks.length,
        pendingTasks: pendingTasks.length
      });

      // Set recent tasks
      setRecentTasks(allTasks.slice(0, 5));
      
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'admin':
        return 'bg-red-100 text-red-800';
      case 'manager':
        return 'bg-yellow-100 text-yellow-800';
      case 'member':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTaskStatusColor = (status) => {
    switch (status) {
      case 'done':
        return 'bg-green-100 text-green-800';
      case 'in-progress':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!user) {
    navigate('/login');
    return null;
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      
      <div className="flex-1 overflow-auto">
        {/* Header */}
        <div className="bg-white shadow-sm border-b border-gray-200 p-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-gray-600 mt-1">Welcome back, {user.name}!</p>
            </div>
            <div className="flex items-center space-x-3">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{user.name}</p>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>
              <span className={`px-3 py-1 text-xs font-semibold rounded-full capitalize ${getRoleBadgeColor(user.role)}`}>
                {user.role}
              </span>
            </div>
          </div>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <>
              {/* Enhanced Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl shadow-lg p-6 border border-blue-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-blue-600 text-sm font-medium">Active Projects</p>
                      <p className="text-3xl font-bold text-blue-900">{stats.totalProjects}</p>
                      <div className="flex items-center mt-2">
                        <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
                        <span className="text-green-500 text-sm">+12%</span>
                      </div>
                    </div>
                    <div className="p-3 bg-blue-500 rounded-full">
                      <FolderPlus className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl shadow-lg p-6 border border-green-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-green-600 text-sm font-medium">Total Tasks</p>
                      <p className="text-3xl font-bold text-green-900">{stats.totalTasks}</p>
                      <div className="flex items-center mt-2">
                        <Target className="w-4 h-4 text-blue-500 mr-1" />
                        <span className="text-blue-500 text-sm">On track</span>
                      </div>
                    </div>
                    <div className="p-3 bg-green-500 rounded-full">
                      <CheckSquare className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl shadow-lg p-6 border border-yellow-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-yellow-600 text-sm font-medium">In Progress</p>
                      <p className="text-3xl font-bold text-yellow-900">{stats.pendingTasks}</p>
                      <div className="flex items-center mt-2">
                        <Clock className="w-4 h-4 text-orange-500 mr-1" />
                        <span className="text-orange-500 text-sm">Urgent: 3</span>
                      </div>
                    </div>
                    <div className="p-3 bg-yellow-500 rounded-full">
                      <Clock className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl shadow-lg p-6 border border-purple-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-purple-600 text-sm font-medium">Completed</p>
                      <p className="text-3xl font-bold text-purple-900">{stats.completedTasks}</p>
                      <div className="flex items-center mt-2">
                        <Zap className="w-4 h-4 text-green-500 mr-1" />
                        <span className="text-green-500 text-sm">
                          {stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0}% rate
                        </span>
                      </div>
                    </div>
                    <div className="p-3 bg-purple-500 rounded-full">
                      <TrendingUp className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Analytics Charts Section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* Task Distribution Pie Chart */}
                <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-semibold text-gray-900">Task Distribution</h3>
                    <BarChart3 className="w-5 h-5 text-gray-500" />
                  </div>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Completed', value: stats.completedTasks, color: '#10B981' },
                          { name: 'In Progress', value: stats.pendingTasks, color: '#F59E0B' },
                          { name: 'Todo', value: stats.totalTasks - stats.completedTasks - stats.pendingTasks, color: '#6B7280' }
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {[
                          { color: '#10B981' },
                          { color: '#F59E0B' },
                          { color: '#6B7280' }
                        ].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Productivity Trend */}
                <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-semibold text-gray-900">Productivity Trend</h3>
                    <TrendingUp className="w-5 h-5 text-gray-500" />
                  </div>
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart
                      data={[
                        { name: 'Mon', completed: 4, created: 6 },
                        { name: 'Tue', completed: 6, created: 8 },
                        { name: 'Wed', completed: 8, created: 5 },
                        { name: 'Thu', completed: 5, created: 7 },
                        { name: 'Fri', completed: 9, created: 4 },
                        { name: 'Sat', completed: 3, created: 2 },
                        { name: 'Sun', completed: 2, created: 3 }
                      ]}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Area type="monotone" dataKey="completed" stackId="1" stroke="#10B981" fill="#10B981" fillOpacity={0.6} />
                      <Area type="monotone" dataKey="created" stackId="2" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.6} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Projects and Tasks Overview */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                {/* Recent Projects */}
                <div className="lg:col-span-2 bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-semibold text-gray-900 flex items-center">
                      <FolderPlus className="w-5 h-5 mr-2 text-blue-600" />
                      Recent Projects
                    </h3>
                    <button
                      onClick={() => navigate('/projects')}
                      className="px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
                    >
                      View all
                    </button>
                  </div>
                  
                  {recentProjects.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FolderPlus className="w-8 h-8 text-gray-400" />
                      </div>
                      <h4 className="text-lg font-medium text-gray-900 mb-2">No projects yet</h4>
                      <p className="text-gray-500 mb-4">Create your first project to get started</p>
                      {(user.role === 'admin' || user.role === 'manager') && (
                        <button
                          onClick={() => navigate('/projects')}
                          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                        >
                          Create Project
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {recentProjects.map((project) => (
                        <div key={project._id} className="group p-4 border-l-4 border-blue-500 bg-gradient-to-r from-blue-50 to-transparent rounded-lg hover:shadow-md transition-all duration-200">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                                {project.title}
                              </h4>
                              <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                                {project.description || 'No description available'}
                              </p>
                              <div className="flex items-center mt-3 space-x-4 text-xs text-gray-500">
                                <div className="flex items-center">
                                  <Users className="w-3 h-3 mr-1" />
                                  <span>{project.members?.length || 0} members</span>
                                </div>
                                {project.deadline && (
                                  <div className="flex items-center">
                                    <Calendar className="w-3 h-3 mr-1" />
                                    <span>Due {new Date(project.deadline).toLocaleDateString()}</span>
                                  </div>
                                )}
                                <div className="flex items-center">
                                  <div className="w-2 h-2 bg-green-500 rounded-full mr-1"></div>
                                  <span>Active</span>
                                </div>
                              </div>
                            </div>
                            <button
                              onClick={() => navigate(`/projects/${project._id}`)}
                              className="ml-4 px-3 py-1 bg-white border border-gray-200 text-gray-700 rounded-md hover:bg-gray-50 transition-colors text-sm font-medium"
                            >
                              Open
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Task Priority & Activity */}
                <div className="space-y-6">
                  {/* Priority Tasks */}
                  <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                        <AlertCircle className="w-4 h-4 mr-2 text-red-500" />
                        Priority Tasks
                      </h3>
                      <button
                        onClick={() => navigate('/tasks')}
                        className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                      >
                        View all
                      </button>
                    </div>
                    
                    {recentTasks.length === 0 ? (
                      <div className="text-center py-8">
                        <CheckSquare className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-gray-500 text-sm">No tasks yet</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {recentTasks.slice(0, 4).map((task) => (
                          <div key={task._id} className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                            <div className={`w-2 h-2 rounded-full mr-3 ${
                              task.priority === 'high' ? 'bg-red-500' : 
                              task.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                            }`}></div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-gray-900 text-sm truncate">{task.title}</h4>
                              <div className="flex items-center mt-1">
                                <span className={`px-2 py-0.5 text-xs font-medium rounded capitalize ${getTaskStatusColor(task.status)}`}>
                                  {task.status}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Recent Activity */}
                  <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                    <div className="flex items-center mb-4">
                      <Activity className="w-4 h-4 mr-2 text-green-500" />
                      <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center text-sm">
                        <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                        <span className="text-gray-600">Task "API Integration" completed</span>
                        <span className="text-gray-400 ml-auto">2h ago</span>
                      </div>
                      <div className="flex items-center text-sm">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                        <span className="text-gray-600">New project "Mobile App" created</span>
                        <span className="text-gray-400 ml-auto">4h ago</span>
                      </div>
                      <div className="flex items-center text-sm">
                        <div className="w-2 h-2 bg-yellow-500 rounded-full mr-3"></div>
                        <span className="text-gray-600">Deadline approaching for "Design Review"</span>
                        <span className="text-gray-400 ml-auto">6h ago</span>
                      </div>
                      <div className="flex items-center text-sm">
                        <div className="w-2 h-2 bg-purple-500 rounded-full mr-3"></div>
                        <span className="text-gray-600">Team member joined project</span>
                        <span className="text-gray-400 ml-auto">8h ago</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-6">Quick Actions</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {(user.role === 'admin' || user.role === 'manager') && (
                    <button
                      onClick={() => navigate('/projects')}
                      className="p-4 text-left bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                    >
                      <FolderPlus className="w-8 h-8 text-blue-600 mb-3" />
                      <div className="font-medium text-blue-900">Create Project</div>
                      <div className="text-sm text-blue-700">Start a new project</div>
                    </button>
                  )}
                  
                  <button
                    onClick={() => navigate('/tasks')}
                    className="p-4 text-left bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
                  >
                    <CheckSquare className="w-8 h-8 text-green-600 mb-3" />
                    <div className="font-medium text-green-900">Add Task</div>
                    <div className="text-sm text-green-700">Create a new task</div>
                  </button>
                  
                  <button
                    onClick={() => navigate('/kanban')}
                    className="p-4 text-left bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors"
                  >
                    <Calendar className="w-8 h-8 text-purple-600 mb-3" />
                    <div className="font-medium text-purple-900">Kanban Board</div>
                    <div className="text-sm text-purple-700">Drag & drop tasks</div>
                  </button>

                  <button
                    onClick={() => navigate('/calendar-view')}
                    className="p-4 text-left bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                  >
                    <Calendar className="w-8 h-8 text-indigo-600 mb-3" />
                    <div className="font-medium text-indigo-900">Calendar View</div>
                    <div className="text-sm text-indigo-700">View deadlines</div>
                  </button>

                  {(user.role === 'admin' || user.role === 'manager') && (
                    <button
                      onClick={() => navigate('/analytics')}
                      className="p-4 text-left bg-yellow-50 hover:bg-yellow-100 rounded-lg transition-colors"
                    >
                      <BarChart3 className="w-8 h-8 text-yellow-600 mb-3" />
                      <div className="font-medium text-yellow-900">Analytics</div>
                      <div className="text-sm text-yellow-700">View reports</div>
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
