import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import projectService from '../services/projectService';
import taskService from '../services/taskService';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight,
  Clock,
  FolderPlus,
  CheckSquare,
  AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

const Calendar = () => {
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedEvents, setSelectedEvents] = useState([]);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  useEffect(() => {
    fetchCalendarData();
  }, [currentDate]);

  const fetchCalendarData = async () => {
    try {
      setLoading(true);
      const allEvents = [];

      // Fetch projects with deadlines
      const projectsResponse = await projectService.getUserProjects();
      if (projectsResponse.success) {
        projectsResponse.projects.forEach(project => {
          if (project.deadline) {
            allEvents.push({
              id: project._id,
              title: project.title,
              date: new Date(project.deadline),
              type: 'project',
              description: project.description,
              status: project.status || 'active'
            });
          }

          // Fetch tasks for each project
          if (project._id) {
            taskService.getProjectTasks(project._id)
              .then(tasksResponse => {
                if (tasksResponse.success) {
                  tasksResponse.tasks.forEach(task => {
                    if (task.dueDate) {
                      allEvents.push({
                        id: task._id,
                        title: task.title,
                        date: new Date(task.dueDate),
                        type: 'task',
                        description: task.description,
                        status: task.status,
                        priority: task.priority,
                        projectTitle: project.title
                      });
                    }
                  });
                  setEvents(prev => [...prev, ...allEvents.filter(e => e.type === 'task')]);
                }
              })
              .catch(error => console.error('Failed to fetch tasks:', error));
          }
        });

        // Set project events
        setEvents(allEvents.filter(e => e.type === 'project'));
      }
    } catch (error) {
      console.error('Failed to fetch calendar data:', error);
      toast.error('Failed to load calendar data');
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const navigateMonth = (direction) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + direction);
    setCurrentDate(newDate);
    setSelectedDate(null);
    setSelectedEvents([]);
  };

  const getEventsForDate = (date) => {
    return events.filter(event => {
      const eventDate = new Date(event.date);
      return eventDate.toDateString() === date.toDateString();
    });
  };

  const handleDateClick = (day) => {
    const clickedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const dayEvents = getEventsForDate(clickedDate);
    
    setSelectedDate(clickedDate);
    setSelectedEvents(dayEvents);
  };

  const isToday = (day) => {
    const today = new Date();
    const checkDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    return checkDate.toDateString() === today.toDateString();
  };

  const isSelected = (day) => {
    if (!selectedDate) return false;
    const checkDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    return checkDate.toDateString() === selectedDate.toDateString();
  };

  const getEventTypeColor = (type, status, priority) => {
    if (type === 'project') {
      return 'bg-blue-500';
    } else {
      if (status === 'done') return 'bg-green-500';
      if (priority === 'high') return 'bg-red-500';
      if (priority === 'medium') return 'bg-yellow-500';
      return 'bg-gray-500';
    }
  };

  const renderCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDay = getFirstDayOfMonth(currentDate);
    const days = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(
        <div key={`empty-${i}`} className="h-24 p-1">
          <div className="h-full"></div>
        </div>
      );
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dayEvents = getEventsForDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day));
      
      days.push(
        <div
          key={day}
          className={`h-24 p-1 cursor-pointer border border-gray-200 hover:bg-gray-50 ${
            isSelected(day) ? 'bg-blue-50 ring-2 ring-blue-300' : ''
          }`}
          onClick={() => handleDateClick(day)}
        >
          <div className="h-full flex flex-col">
            <div className={`text-sm font-medium mb-1 ${
              isToday(day) 
                ? 'bg-blue-500 text-white w-6 h-6 rounded-full flex items-center justify-center' 
                : 'text-gray-700'
            }`}>
              {day}
            </div>
            <div className="flex-1 space-y-1 overflow-hidden">
              {dayEvents.slice(0, 2).map((event, index) => (
                <div
                  key={index}
                  className={`text-xs px-1 py-0.5 rounded text-white truncate ${getEventTypeColor(event.type, event.status, event.priority)}`}
                >
                  {event.title}
                </div>
              ))}
              {dayEvents.length > 2 && (
                <div className="text-xs text-gray-500">
                  +{dayEvents.length - 2} more
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return days;
  };

  const getUpcomingEvents = () => {
    const today = new Date();
    const upcoming = events
      .filter(event => new Date(event.date) >= today)
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(0, 5);
    
    return upcoming;
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      
      <div className="flex-1 overflow-auto">
        {/* Header */}
        <div className="bg-white shadow-sm border-b border-gray-200 p-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <CalendarIcon className="w-8 h-8 mr-3 text-blue-600" />
                Calendar
              </h1>
              <p className="text-gray-600 mt-1">View project deadlines and task due dates</p>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigateMonth(-1)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-xl font-semibold text-gray-900 min-w-[200px] text-center">
                {months[currentDate.getMonth()]} {currentDate.getFullYear()}
              </span>
              <button
                onClick={() => navigateMonth(1)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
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
            <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
              {/* Calendar Grid */}
              <div className="xl:col-span-3">
                <div className="bg-white rounded-lg shadow-md border border-gray-200">
                  {/* Calendar Header */}
                  <div className="grid grid-cols-7 border-b border-gray-200">
                    {daysOfWeek.map(day => (
                      <div key={day} className="p-4 text-center font-semibold text-gray-700 bg-gray-50">
                        {day}
                      </div>
                    ))}
                  </div>
                  
                  {/* Calendar Days */}
                  <div className="grid grid-cols-7">
                    {renderCalendarDays()}
                  </div>
                </div>
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                {/* Upcoming Events */}
                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Clock className="w-5 h-5 mr-2 text-blue-600" />
                    Upcoming Events
                  </h3>
                  
                  {getUpcomingEvents().length === 0 ? (
                    <p className="text-gray-500 text-sm">No upcoming events</p>
                  ) : (
                    <div className="space-y-3">
                      {getUpcomingEvents().map((event, index) => (
                        <div key={index} className="p-3 border border-gray-200 rounded-lg">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900 text-sm">{event.title}</h4>
                              <p className="text-xs text-gray-500 mt-1">
                                {event.type === 'project' ? 'Project Deadline' : 'Task Due'}
                              </p>
                              {event.projectTitle && (
                                <p className="text-xs text-gray-500">
                                  in {event.projectTitle}
                                </p>
                              )}
                            </div>
                            <div className="text-right">
                              <div className="text-xs text-gray-600">
                                {event.date.toLocaleDateString()}
                              </div>
                              {event.type === 'project' ? (
                                <FolderPlus className="w-4 h-4 text-blue-600 mt-1 ml-auto" />
                              ) : (
                                <CheckSquare className={`w-4 h-4 mt-1 ml-auto ${
                                  event.status === 'done' ? 'text-green-600' : 'text-gray-400'
                                }`} />
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Selected Date Events */}
                {selectedDate && (
                  <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      {selectedDate.toLocaleDateString('en-US', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </h3>
                    
                    {selectedEvents.length === 0 ? (
                      <p className="text-gray-500 text-sm">No events on this date</p>
                    ) : (
                      <div className="space-y-3">
                        {selectedEvents.map((event, index) => (
                          <div key={index} className="p-3 border border-gray-200 rounded-lg">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h4 className="font-medium text-gray-900 text-sm flex items-center">
                                  {event.type === 'project' ? (
                                    <FolderPlus className="w-4 h-4 mr-2 text-blue-600" />
                                  ) : (
                                    <CheckSquare className="w-4 h-4 mr-2 text-gray-600" />
                                  )}
                                  {event.title}
                                </h4>
                                <p className="text-xs text-gray-500 mt-1">
                                  {event.type === 'project' ? 'Project Deadline' : 'Task Due'}
                                </p>
                                {event.projectTitle && (
                                  <p className="text-xs text-gray-500">
                                    Project: {event.projectTitle}
                                  </p>
                                )}
                                {event.description && (
                                  <p className="text-xs text-gray-600 mt-1">
                                    {event.description}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center space-x-2">
                                {event.priority && event.type === 'task' && (
                                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                                    event.priority === 'high' ? 'bg-red-100 text-red-800' :
                                    event.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-green-100 text-green-800'
                                  }`}>
                                    {event.priority}
                                  </span>
                                )}
                                {event.status && (
                                  <span className={`px-2 py-1 text-xs font-semibold rounded-full capitalize ${
                                    event.status === 'done' ? 'bg-green-100 text-green-800' :
                                    event.status === 'in-progress' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-gray-100 text-gray-800'
                                  }`}>
                                    {event.status}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Legend */}
                <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Legend</h3>
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <div className="w-4 h-4 bg-blue-500 rounded mr-3"></div>
                      <span className="text-sm text-gray-700">Project Deadlines</span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-4 h-4 bg-red-500 rounded mr-3"></div>
                      <span className="text-sm text-gray-700">High Priority Tasks</span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-4 h-4 bg-yellow-500 rounded mr-3"></div>
                      <span className="text-sm text-gray-700">Medium Priority Tasks</span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-4 h-4 bg-green-500 rounded mr-3"></div>
                      <span className="text-sm text-gray-700">Completed Tasks</span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-4 h-4 bg-gray-500 rounded mr-3"></div>
                      <span className="text-sm text-gray-700">Low Priority Tasks</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Calendar;