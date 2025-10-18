import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import taskService from '../services/taskService';
import projectService from '../services/projectService';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart,
  RadialBarChart,
  RadialBar
} from 'recharts';
import { 
  TrendingUp, 
  Users, 
  Clock, 
  Target,
  Award,
  Activity,
  Calendar,
  Download,
  Filter
} from 'lucide-react';
import Sidebar from '../components/Sidebar';

const Analytics = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [analytics, setAnalytics] = useState({
    taskCompletion: [],
    projectProgress: [],
    teamPerformance: [],
    productivity: [],
    statusDistribution: [],
    priorityBreakdown: []
  });

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4'];

  useEffect(() => {
    fetchAnalyticsData();
  }, [selectedPeriod]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      
      // Fetch projects
      const projectsResponse = await projectService.getUserProjects();
      let allProjects = [];
      if (projectsResponse.success) {
        allProjects = projectsResponse.projects;
        setProjects(allProjects);
      }

      // Fetch all tasks
      let allTasks = [];
      for (const project of allProjects) {
        try {
          const tasksResponse = await taskService.getProjectTasks(project._id);
          if (tasksResponse.success) {
            allTasks.push(...tasksResponse.tasks.map(task => ({ 
              ...task, 
              projectTitle: project.title 
            })));
          }
        } catch (error) {
          console.error(`Failed to fetch tasks for project ${project._id}`);
        }
      }

      setTasks(allTasks);
      generateAnalytics(allTasks, allProjects);
    } catch (error) {
      console.error('Failed to fetch analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateAnalytics = (tasks, projects) => {
    // Task Status Distribution
    const statusCounts = tasks.reduce((acc, task) => {
      acc[task.status] = (acc[task.status] || 0) + 1;
      return acc;
    }, {});

    const statusDistribution = Object.entries(statusCounts).map(([status, count]) => ({
      name: status.charAt(0).toUpperCase() + status.slice(1),
      value: count,
      percentage: ((count / tasks.length) * 100).toFixed(1)
    }));

    // Priority Breakdown
    const priorityCounts = tasks.reduce((acc, task) => {
      const priority = task.priority || 'none';
      acc[priority] = (acc[priority] || 0) + 1;
      return acc;
    }, {});

    const priorityBreakdown = Object.entries(priorityCounts).map(([priority, count]) => ({
      name: priority.charAt(0).toUpperCase() + priority.slice(1),
      value: count
    }));

    // Weekly Productivity (mock data for demo)
    const productivity = [
      { week: 'Week 1', completed: 12, created: 15, efficiency: 80 },
      { week: 'Week 2', completed: 18, created: 20, efficiency: 90 },
      { week: 'Week 3', completed: 15, created: 18, efficiency: 83 },
      { week: 'Week 4', completed: 22, created: 25, efficiency: 88 }
    ];

    // Project Progress
    const projectProgress = projects.map(project => {
      const projectTasks = tasks.filter(task => task.project === project._id);
      const completedTasks = projectTasks.filter(task => task.status === 'done');
      const progress = projectTasks.length > 0 ? (completedTasks.length / projectTasks.length) * 100 : 0;
      
      return {
        name: project.title,
        progress: Math.round(progress),
        total: projectTasks.length,
        completed: completedTasks.length
      };
    });

    // Team Performance (mock data)
    const teamPerformance = [
      { member: 'Alice Johnson', completed: 28, inProgress: 5, efficiency: 92 },
      { member: 'Bob Smith', completed: 24, inProgress: 8, efficiency: 86 },
      { member: 'Carol Wilson', completed: 31, inProgress: 3, efficiency: 95 },
      { member: 'David Brown', completed: 19, inProgress: 6, efficiency: 79 }
    ];

    // Task Completion Trend
    const taskCompletion = [
      { date: '2024-01-01', completed: 5, created: 8 },
      { date: '2024-01-02', completed: 7, created: 6 },
      { date: '2024-01-03', completed: 9, created: 10 },
      { date: '2024-01-04', completed: 6, created: 7 },
      { date: '2024-01-05', completed: 11, created: 9 },
      { date: '2024-01-06', completed: 8, created: 5 },
      { date: '2024-01-07', completed: 4, created: 6 }
    ];

      setAnalytics({
      statusDistribution,
      priorityBreakdown,
      productivity,
      projectProgress,
      teamPerformance,
      taskCompletion
    });
  };

  const StatCard = ({ title, value, change, icon: Icon, color }) => (
    <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
          {change && (
            <div className="flex items-center mt-2">
              <TrendingUp className={`w-4 h-4 mr-1 ${change > 0 ? 'text-green-500' : 'text-red-500'}`} />
              <span className={`text-sm ${change > 0 ? 'text-green-500' : 'text-red-500'}`}>
                {change > 0 ? '+' : ''}{change}%
              </span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-full ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );

  const getProgressBarColor = (rate) => {
    if (rate >= 80) return 'bg-green-500';
    if (rate >= 60) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'text-green-600';
      case 'active':
        return 'text-blue-600';
      case 'on-hold':
        return 'text-yellow-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      
      <div className="flex-1 overflow-auto">
        {/* Header */}
        <div className="bg-white shadow-sm border-b border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <Activity className="w-6 h-6 mr-2 text-blue-600" />
                Analytics & Reports
              </h1>
              <p className="text-gray-600">Comprehensive insights into team performance and project progress</p>
            </div>
            
            <div className="flex items-center space-x-4">
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="quarter">This Quarter</option>
                <option value="year">This Year</option>
              </select>
              
              <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex items-center">
                <Download className="w-4 h-4 mr-2" />
                Export Report
              </button>
            </div>
          </div>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Overview Stats */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                  <div className="flex items-center">
                    <div className="p-3 bg-blue-100 rounded-lg">
                      <Target className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="ml-4">
                      <h3 className="text-lg font-semibold text-gray-900">Total Projects</h3>
                      <p className="text-3xl font-bold text-blue-600">{analytics.overview.totalProjects}</p>
                      <p className="text-sm text-gray-500">
                        {analytics.overview.activeProjects} active, {analytics.overview.completedProjects} completed
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                  <div className="flex items-center">
                    <div className="p-3 bg-green-100 rounded-lg">
                      <CheckCircle className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="ml-4">
                      <h3 className="text-lg font-semibold text-gray-900">Tasks Completed</h3>
                      <p className="text-3xl font-bold text-green-600">{analytics.overview.completedTasks}</p>
                      <p className="text-sm text-gray-500">
                        of {analytics.overview.totalTasks} total tasks
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                  <div className="flex items-center">
                    <div className="p-3 bg-yellow-100 rounded-lg">
                      <Activity className="w-6 h-6 text-yellow-600" />
                    </div>
                    <div className="ml-4">
                      <h3 className="text-lg font-semibold text-gray-900">In Progress</h3>
                      <p className="text-3xl font-bold text-yellow-600">{analytics.overview.inProgressTasks}</p>
                      <p className="text-sm text-gray-500">
                        {analytics.overview.pendingTasks} pending
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                  <div className="flex items-center">
                    <div className="p-3 bg-red-100 rounded-lg">
                      <AlertCircle className="w-6 h-6 text-red-600" />
                    </div>
                    <div className="ml-4">
                      <h3 className="text-lg font-semibold text-gray-900">Overdue Tasks</h3>
                      <p className="text-3xl font-bold text-red-600">{analytics.overview.overdueTasks}</p>
                      <p className="text-sm text-gray-500">
                        {analytics.productivity.overdueRate}% of total
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Productivity Metrics */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                    <TrendingUp className="w-6 h-6 mr-2 text-green-600" />
                    Completion Rate
                  </h3>
                  <div className="text-center">
                    <div className="text-4xl font-bold text-green-600 mb-2">
                      {analytics.productivity.completionRate}%
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${getProgressBarColor(analytics.productivity.completionRate)}`}
                        style={{ width: `${analytics.productivity.completionRate}%` }}
                      ></div>
                    </div>
                    <p className="text-sm text-gray-500 mt-2">
                      {analytics.overview.completedTasks} of {analytics.overview.totalTasks} tasks completed
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                    <Activity className="w-6 h-6 mr-2 text-blue-600" />
                    Avg Tasks per Project
                  </h3>
                  <div className="text-center">
                    <div className="text-4xl font-bold text-blue-600 mb-2">
                      {analytics.productivity.averageTasksPerProject}
                    </div>
                    <p className="text-sm text-gray-500">
                      Total: {analytics.overview.totalTasks} tasks across {analytics.overview.totalProjects} projects
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                    <AlertCircle className="w-6 h-6 mr-2 text-red-600" />
                    Overdue Rate
                  </h3>
                  <div className="text-center">
                    <div className="text-4xl font-bold text-red-600 mb-2">
                      {analytics.productivity.overdueRate}%
                    </div>
                    <p className="text-sm text-gray-500">
                      {analytics.overview.overdueTasks} overdue of {analytics.overview.totalTasks} total tasks
                    </p>
                  </div>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Task Status Distribution */}
                <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                  <h3 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                    <PieChart className="w-6 h-6 mr-2 text-purple-600" />
                    Task Status Distribution
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="w-4 h-4 bg-green-500 rounded mr-3"></div>
                        <span className="text-sm font-medium">Completed</span>
                      </div>
                      <span className="text-sm text-gray-600">
                        {analytics.tasksByStatus.done} ({analytics.overview.totalTasks > 0 ? Math.round((analytics.tasksByStatus.done / analytics.overview.totalTasks) * 100) : 0}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="w-4 h-4 bg-yellow-500 rounded mr-3"></div>
                        <span className="text-sm font-medium">In Progress</span>
                      </div>
                      <span className="text-sm text-gray-600">
                        {analytics.tasksByStatus['in-progress']} ({analytics.overview.totalTasks > 0 ? Math.round((analytics.tasksByStatus['in-progress'] / analytics.overview.totalTasks) * 100) : 0}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="w-4 h-4 bg-gray-500 rounded mr-3"></div>
                        <span className="text-sm font-medium">Pending</span>
                      </div>
                      <span className="text-sm text-gray-600">
                        {analytics.tasksByStatus.pending} ({analytics.overview.totalTasks > 0 ? Math.round((analytics.tasksByStatus.pending / analytics.overview.totalTasks) * 100) : 0}%)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Task Priority Distribution */}
                <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                  <h3 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
                    <BarChart3 className="w-6 h-6 mr-2 text-orange-600" />
                    Task Priority Distribution
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="w-4 h-4 bg-red-500 rounded mr-3"></div>
                        <span className="text-sm font-medium">High Priority</span>
                      </div>
                      <span className="text-sm text-gray-600">
                        {analytics.tasksByPriority.high} ({analytics.overview.totalTasks > 0 ? Math.round((analytics.tasksByPriority.high / analytics.overview.totalTasks) * 100) : 0}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="w-4 h-4 bg-yellow-500 rounded mr-3"></div>
                        <span className="text-sm font-medium">Medium Priority</span>
                      </div>
                      <span className="text-sm text-gray-600">
                        {analytics.tasksByPriority.medium} ({analytics.overview.totalTasks > 0 ? Math.round((analytics.tasksByPriority.medium / analytics.overview.totalTasks) * 100) : 0}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="w-4 h-4 bg-green-500 rounded mr-3"></div>
                        <span className="text-sm font-medium">Low Priority</span>
                      </div>
                      <span className="text-sm text-gray-600">
                        {analytics.tasksByPriority.low} ({analytics.overview.totalTasks > 0 ? Math.round((analytics.tasksByPriority.low / analytics.overview.totalTasks) * 100) : 0}%)
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Project Performance Table */}
              <div className="bg-white rounded-lg shadow-md border border-gray-200">
                <div className="p-6 border-b border-gray-200">
                  <h3 className="text-xl font-semibold text-gray-900 flex items-center">
                    <Target className="w-6 h-6 mr-2 text-blue-600" />
                    Project Performance
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  {analytics.projectStats.length === 0 ? (
                    <div className="p-8 text-center">
                      <Target className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                      <p className="text-gray-500">No projects found</p>
                    </div>
                  ) : (
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Project
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Tasks
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Completed
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Overdue
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Progress
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Deadline
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {analytics.projectStats.map((project) => (
                          <tr key={project.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900">{project.title}</div>
                              <div className={`text-sm capitalize ${getStatusColor(project.status)}`}>
                                {project.status}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {project.totalTasks}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {project.completedTasks}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {project.overdueTasks > 0 ? (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                  {project.overdueTasks} overdue
                                </span>
                              ) : (
                                <span className="text-sm text-gray-500">None</span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <div className="w-16 bg-gray-200 rounded-full h-2 mr-3">
                                  <div
                                    className={`h-2 rounded-full ${getProgressBarColor(project.completionRate)}`}
                                    style={{ width: `${project.completionRate}%` }}
                                  ></div>
                                </div>
                                <span className="text-sm text-gray-900">{project.completionRate}%</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {project.deadline ? (
                                <div className="flex items-center">
                                  <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                                  {new Date(project.deadline).toLocaleDateString()}
                                </div>
                              ) : (
                                <span className="text-gray-500">No deadline</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Analytics;
