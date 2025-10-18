import React, { useState, useEffect } from 'react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { useAuth } from '../context/AuthContext';
import taskService from '../services/taskService';
import projectService from '../services/projectService';
import { 
  Plus, 
  MoreHorizontal, 
  User, 
  Calendar, 
  Flag,
  Clock,
  Filter,
  Search
} from 'lucide-react';
import Sidebar from '../components/Sidebar';

const ItemTypes = {
  TASK: 'task'
};

const TaskCard = ({ task, moveTask }) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: ItemTypes.TASK,
    item: { id: task._id, status: task.status },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }));

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div
      ref={drag}
      className={`p-4 bg-white rounded-lg shadow-sm border border-gray-200 cursor-move transition-all duration-200 hover:shadow-md ${
        isDragging ? 'opacity-50 rotate-5' : ''
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <h4 className="font-medium text-gray-900 text-sm leading-tight">{task.title}</h4>
        <button className="text-gray-400 hover:text-gray-600">
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>
      
      {task.description && (
        <p className="text-gray-600 text-xs mb-3 line-clamp-2">{task.description}</p>
      )}
      
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {task.priority && (
            <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getPriorityColor(task.priority)}`}>
              <Flag className="w-3 h-3 inline mr-1" />
              {task.priority}
            </span>
          )}
          {task.assignedTo && (
            <div className="flex items-center">
              <div className="w-5 h-5 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                <span className="text-white text-xs font-bold">
                  {task.assignedTo.name?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
            </div>
          )}
        </div>
        
        {task.deadline && (
          <div className="flex items-center text-gray-500">
            <Calendar className="w-3 h-3 mr-1" />
            <span className="text-xs">{new Date(task.deadline).toLocaleDateString()}</span>
          </div>
        )}
      </div>
    </div>
  );
};

const Column = ({ title, tasks, status, moveTask, onAddTask, color }) => {
  const [{ isOver }, drop] = useDrop(() => ({
    accept: ItemTypes.TASK,
    drop: (item) => {
      if (item.status !== status) {
        moveTask(item.id, status);
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  }));

  return (
    <div className="flex-1 min-w-0">
      <div className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center">
            <div className={`w-3 h-3 rounded-full ${color} mr-2`}></div>
            <h3 className="font-semibold text-gray-900 uppercase tracking-wide text-sm">
              {title}
            </h3>
            <span className="ml-2 px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-medium">
              {tasks.length}
            </span>
          </div>
          <button
            onClick={() => onAddTask(status)}
            className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      <div
        ref={drop}
        className={`min-h-[500px] p-3 rounded-lg transition-colors ${
          isOver ? 'bg-blue-50 border-2 border-dashed border-blue-300' : 'bg-gray-50'
        }`}
      >
        <div className="space-y-3">
          {tasks.map((task) => (
            <TaskCard key={task._id} task={task} moveTask={moveTask} />
          ))}
          
          {tasks.length === 0 && (
            <div className="text-center py-8">
              <div className="text-gray-400 mb-2">
                <Clock className="w-8 h-8 mx-auto" />
              </div>
              <p className="text-gray-500 text-sm">No tasks</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const Kanban = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('all');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBy, setFilterBy] = useState('all');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch projects
      const projectsResponse = await projectService.getUserProjects();
      if (projectsResponse.success) {
        setProjects(projectsResponse.projects);
      }

      // Fetch all tasks
      let allTasks = [];
      if (projectsResponse.success) {
        for (const project of projectsResponse.projects) {
          try {
            const tasksResponse = await taskService.getProjectTasks(project._id);
            if (tasksResponse.success) {
              allTasks.push(...tasksResponse.tasks.map(task => ({ ...task, projectTitle: project.title })));
            }
          } catch (error) {
            console.error(`Failed to fetch tasks for project ${project._id}`);
          }
        }
      }

      // Also fetch assigned tasks
      try {
        const myTasksResponse = await taskService.getMyTasks();
        if (myTasksResponse.success) {
          // Add assigned tasks that might not be in projects
          const assignedTasks = myTasksResponse.tasks.filter(
            assignedTask => !allTasks.find(task => task._id === assignedTask._id)
          );
          allTasks.push(...assignedTasks);
        }
      } catch (error) {
        console.error('Failed to fetch assigned tasks');
      }

      setTasks(allTasks);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const moveTask = async (taskId, newStatus) => {
    try {
      // Optimistic update
      setTasks(prev => 
        prev.map(task => 
          task._id === taskId ? { ...task, status: newStatus } : task
        )
      );

      // Update on server
      await taskService.updateTask(taskId, { status: newStatus });
    } catch (error) {
      console.error('Failed to update task:', error);
      // Revert optimistic update
      fetchData();
    }
  };

  const handleAddTask = (status) => {
    // This would open a modal or navigate to create task page
    console.log('Add task with status:', status);
  };

  // Filter tasks
  const filteredTasks = tasks.filter(task => {
    const matchesProject = selectedProject === 'all' || task.project === selectedProject;
    const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         task.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterBy === 'all' || 
                         (filterBy === 'assigned' && task.assignedTo?._id === user._id) ||
                         (filterBy === 'priority' && task.priority === 'high');
    
    return matchesProject && matchesSearch && matchesFilter;
  });

  const columns = [
    {
      title: 'To Do',
      status: 'pending',
      color: 'bg-gray-400',
      tasks: filteredTasks.filter(task => task.status === 'pending')
    },
    {
      title: 'In Progress',
      status: 'in-progress',
      color: 'bg-blue-500',
      tasks: filteredTasks.filter(task => task.status === 'in-progress')
    },
    {
      title: 'Review',
      status: 'review',
      color: 'bg-yellow-500',
      tasks: filteredTasks.filter(task => task.status === 'review')
    },
    {
      title: 'Done',
      status: 'done',
      color: 'bg-green-500',
      tasks: filteredTasks.filter(task => task.status === 'done')
    }
  ];

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      
      <div className="flex-1 overflow-hidden">
        {/* Header */}
        <div className="bg-white shadow-sm border-b border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Kanban Board</h1>
              <p className="text-gray-600">Drag and drop tasks to update their status</p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex items-center space-x-4">
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search tasks..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Projects</option>
              {projects.map(project => (
                <option key={project._id} value={project._id}>{project.title}</option>
              ))}
            </select>

            <select
              value={filterBy}
              onChange={(e) => setFilterBy(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Tasks</option>
              <option value="assigned">Assigned to Me</option>
              <option value="priority">High Priority</option>
            </select>
          </div>
        </div>

        {/* Kanban Board */}
        <div className="flex-1 overflow-auto p-6">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <DndProvider backend={HTML5Backend}>
              <div className="flex space-x-6 h-full">
                {columns.map((column) => (
                  <Column
                    key={column.status}
                    title={column.title}
                    tasks={column.tasks}
                    status={column.status}
                    moveTask={moveTask}
                    onAddTask={handleAddTask}
                    color={column.color}
                  />
                ))}
              </div>
            </DndProvider>
          )}
        </div>
      </div>
    </div>
  );
};

export default Kanban;