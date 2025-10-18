import axios from 'axios';

const API_URL = 'http://localhost:5000/api/v1/auth';

// Set up axios interceptor for authentication
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Get all users (Admin only)
export const getAllUsers = async () => {
  try {
    const response = await axios.get(`${API_URL}/users`);
    return {
      success: true,
      users: response.data.users || response.data
    };
  } catch (error) {
    console.error('Get users error:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to fetch users'
    };
  }
};

// Create new user (Admin only)
export const createUser = async (userData) => {
  try {
    const response = await axios.post(`${API_URL}/register`, userData);
    return {
      success: true,
      user: response.data.user,
      message: 'User created successfully'
    };
  } catch (error) {
    console.error('Create user error:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to create user'
    };
  }
};

// Update user (Admin only)
export const updateUser = async (userId, userData) => {
  try {
    const response = await axios.put(`${API_URL}/user/${userId}`, userData);
    return {
      success: true,
      user: response.data.user,
      message: 'User updated successfully'
    };
  } catch (error) {
    console.error('Update user error:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to update user'
    };
  }
};

// Delete user (Admin only)
export const deleteUser = async (userId) => {
  try {
    const response = await axios.delete(`${API_URL}/user/${userId}`);
    return {
      success: true,
      message: 'User deleted successfully'
    };
  } catch (error) {
    console.error('Delete user error:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to delete user'
    };
  }
};

// Toggle user status (Admin only)
export const toggleUserStatus = async (userId, isActive) => {
  try {
    const response = await axios.patch(`${API_URL}/user/${userId}/status`, { isActive });
    return {
      success: true,
      user: response.data.user,
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully`
    };
  } catch (error) {
    console.error('Toggle user status error:', error);
    return {
      success: false,
      message: error.response?.data?.message || 'Failed to update user status'
    };
  }
};

const userService = {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  toggleUserStatus
};

export default userService;