import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Home, 
  FolderPlus, 
  CheckSquare, 
  Calendar, 
  CalendarDays,
  Columns,
  Users, 
  BarChart3, 
  Settings, 
  LogOut,
  Activity
} from 'lucide-react';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const menuItems = [
    { path: '/dashboard', icon: Home, label: 'Dashboard', roles: ['admin', 'manager', 'member'] },
    { path: '/projects', icon: FolderPlus, label: 'Projects', roles: ['admin', 'manager', 'member'] },
    { path: '/tasks', icon: CheckSquare, label: 'Tasks', roles: ['admin', 'manager', 'member'] },
    { path: '/kanban', icon: Columns, label: 'Kanban Board', roles: ['admin', 'manager', 'member'] },
    { path: '/calendar-view', icon: CalendarDays, label: 'Calendar View', roles: ['admin', 'manager', 'member'] },
    { path: '/calendar', icon: Calendar, label: 'Schedule', roles: ['admin', 'manager', 'member'] },
    { path: '/analytics', icon: BarChart3, label: 'Analytics', roles: ['admin', 'manager'] },
    { path: '/team', icon: Users, label: 'Team Management', roles: ['admin'] },
    { path: '/activity', icon: Activity, label: 'Activity Log', roles: ['admin', 'manager', 'member'] },
    { path: '/settings', icon: Settings, label: 'Settings', roles: ['admin', 'manager', 'member'] }
  ];

  // Filter menu items based on user role
  const filteredMenuItems = menuItems.filter(item => 
    item.roles.includes(user?.role)
  );

  const isActive = (path) => location.pathname === path;

  return (
    <div className="bg-white h-full w-64 shadow-lg border-r border-gray-200 flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900">
          Task<span className="text-blue-600">HUB</span>
        </h1>
      </div>

      {/* User Profile */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <span className="text-blue-600 font-semibold text-sm">
              {user?.name?.charAt(0)?.toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
            <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4 space-y-2">
        {filteredMenuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                isActive(item.path)
                  ? 'bg-blue-50 text-blue-600 border-r-2 border-blue-600'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-blue-600'
              }`}
            >
              <Icon className="w-5 h-5 mr-3" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Logout Button */}
      <div className="p-4 border-t border-gray-200">
        <button
          onClick={handleLogout}
          className="w-full flex items-center px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut className="w-5 h-5 mr-3" />
          Logout
        </button>
      </div>
    </div>
  );
};

export default Sidebar;