import React, { useState, useEffect } from 'react';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import { useAuth } from '../context/AuthContext';
import taskService from '../services/taskService';
import projectService from '../services/projectService';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Users, 
  Filter,
  Plus,
  Eye,
  Edit
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const localizer = momentLocalizer(moment);

const CalendarView = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('month');
  const [date, setDate] = useState(new Date());
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showEventModal, setShowEventModal] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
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
              projectTitle: project.title,
              projectColor: getProjectColor(project._id)
            })));
          }
        } catch (error) {
          console.error(`Failed to fetch tasks for project ${project._id}`);
        }
      }

      // Also fetch assigned tasks
      try {
        const myTasksResponse = await taskService.getMyTasks();
        if (myTasksResponse.success) {
          const assignedTasks = myTasksResponse.tasks.filter(
            assignedTask => !allTasks.find(task => task._id === assignedTask._id)
          );
          allTasks.push(...assignedTasks.map(task => ({
            ...task,
            projectTitle: 'Personal Task',
            projectColor: '#6B7280'
          })));
        }
      } catch (error) {
        console.error('Failed to fetch assigned tasks');
      }

      setTasks(allTasks);
      
      // Convert tasks to calendar events
      const calendarEvents = [];
      
      // Add task deadlines
      allTasks.forEach(task => {
        if (task.deadline) {
          calendarEvents.push({
            id: `task-${task._id}`,
            title: `📋 ${task.title}`,
            start: new Date(task.deadline),
            end: new Date(task.deadline),
            allDay: true,
            type: 'task',
            task: task,
            color: task.projectColor || getStatusColor(task.status),
            textColor: '#FFFFFF'
          });
        }
      });

      // Add project deadlines
      allProjects.forEach(project => {
        if (project.deadline) {
          calendarEvents.push({
            id: `project-${project._id}`,
            title: `🎯 ${project.title}`,
            start: new Date(project.deadline),
            end: new Date(project.deadline),
            allDay: true,
            type: 'project',
            project: project,
            color: getProjectColor(project._id),
            textColor: '#FFFFFF'
          });
        }
      });

      setEvents(calendarEvents);
    } catch (error) {
      console.error('Failed to fetch calendar data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getProjectColor = (projectId) => {
    const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16'];
    const index = projectId.charCodeAt(projectId.length - 1) % colors.length;
    return colors[index];
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'done':
        return '#10B981';
      case 'in-progress':
        return '#3B82F6';
      case 'review':
        return '#F59E0B';
      default:
        return '#6B7280';
    }
  };

  const handleSelectEvent = (event) => {
    setSelectedEvent(event);
    setShowEventModal(true);
  };

  const handleSelectSlot = ({ start, end }) => {
    // Handle creating new events
    console.log('Selected slot:', start, end);
  };

  const eventStyleGetter = (event) => {
    return {
      style: {
        backgroundColor: event.color,
        borderRadius: '6px',
        opacity: 0.8,
        color: event.textColor,
        border: 'none',
        fontSize: '12px',
        padding: '2px 6px'
      }
    };
  };

  const CustomToolbar = ({ label, onNavigate, onView, view: currentView }) => {
    return (
      <div className="flex items-center justify-between mb-6 p-4 bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => onNavigate('PREV')}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            ←
          </button>
          <button
            onClick={() => onNavigate('TODAY')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
          >
            Today
          </button>
          <button
            onClick={() => onNavigate('NEXT')}
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            →
          </button>
          <h2 className="text-xl font-semibold text-gray-900 ml-4">{label}</h2>
        </div>
        
        <div className="flex items-center space-x-2">
          {['month', 'week', 'day', 'agenda'].map((viewType) => (
            <button
              key={viewType}
              onClick={() => onView(viewType)}
              className={`px-4 py-2 rounded-lg font-medium capitalize ${
                currentView === viewType
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {viewType}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      
      <div className="flex-1 overflow-hidden">
        {/* Header */}
        <div className="bg-white shadow-sm border-b border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <CalendarIcon className="w-6 h-6 mr-2 text-blue-600" />
                Calendar View
              </h1>
              <p className="text-gray-600">Track deadlines and project milestones</p>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-sm">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-blue-500 rounded mr-2"></div>
                  <span>Tasks</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-green-500 rounded mr-2"></div>
                  <span>Projects</span>
                </div>
              </div>
              
              <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex items-center">
                <Plus className="w-4 h-4 mr-2" />
                Add Event
              </button>
            </div>
          </div>
        </div>

        {/* Calendar */}
        <div className="flex-1 overflow-auto p-6">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4" style={{ height: 'calc(100vh - 200px)' }}>
              <Calendar
                localizer={localizer}
                events={events}
                startAccessor="start"
                endAccessor="end"
                view={view}
                date={date}
                onView={setView}
                onNavigate={setDate}
                onSelectEvent={handleSelectEvent}
                onSelectSlot={handleSelectSlot}
                selectable
                eventPropGetter={eventStyleGetter}
                components={{
                  toolbar: CustomToolbar
                }}
                formats={{
                  eventTimeRangeFormat: () => '',
                  agendaTimeRangeFormat: () => '',
                }}
                dayPropGetter={(date) => ({
                  style: {
                    backgroundColor: moment(date).isSame(moment(), 'day') ? '#EEF2FF' : 'transparent'
                  }
                })}
              />
            </div>
          )}
        </div>
      </div>

      {/* Event Details Modal */}
      {showEventModal && selectedEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {selectedEvent.type === 'task' ? 'Task Details' : 'Project Details'}
              </h3>
              <button
                onClick={() => setShowEventModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-gray-900">{selectedEvent.title}</h4>
                {selectedEvent.type === 'task' && selectedEvent.task.description && (
                  <p className="text-gray-600 text-sm mt-1">{selectedEvent.task.description}</p>
                )}
                {selectedEvent.type === 'project' && selectedEvent.project.description && (
                  <p className="text-gray-600 text-sm mt-1">{selectedEvent.project.description}</p>
                )}
              </div>

              <div className="flex items-center space-x-4 text-sm text-gray-600">
                <div className="flex items-center">
                  <Clock className="w-4 h-4 mr-1" />
                  <span>{moment(selectedEvent.start).format('MMMM D, YYYY')}</span>
                </div>
                
                {selectedEvent.type === 'task' && selectedEvent.task.status && (
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    selectedEvent.task.status === 'done' ? 'bg-green-100 text-green-800' :
                    selectedEvent.task.status === 'in-progress' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {selectedEvent.task.status}
                  </span>
                )}
              </div>

              {selectedEvent.type === 'project' && selectedEvent.project.members && (
                <div className="flex items-center">
                  <Users className="w-4 h-4 mr-2 text-gray-500" />
                  <span className="text-sm text-gray-600">
                    {selectedEvent.project.members.length} team member{selectedEvent.project.members.length !== 1 ? 's' : ''}
                  </span>
                </div>
              )}

              <div className="flex space-x-3 mt-6">
                <button
                  onClick={() => {
                    // Navigate to task/project details
                    setShowEventModal(false);
                  }}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex items-center justify-center"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View Details
                </button>
                <button
                  onClick={() => {
                    // Open edit modal
                    setShowEventModal(false);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium flex items-center justify-center"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarView;
