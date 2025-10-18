import axios from 'axios';

const API_URL = 'http://localhost:5000/api/v1/tasks';

// Create a new task
export const createTask = async (taskData) => {
  try {
    const response = await axios.post(`${API_URL}/create`, taskData);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Get all tasks for a project
export const getProjectTasks = async (projectId) => {
  try {
    const response = await axios.get(`${API_URL}/project/${projectId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Get tasks assigned to me
export const getMyTasks = async () => {
  try {
    const response = await axios.get(`${API_URL}/my-tasks`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Update task
export const updateTask = async (taskId, taskData) => {
  try {
    const response = await axios.put(`${API_URL}/${taskId}`, taskData);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Update task status
export const updateTaskStatus = async (taskId, status) => {
  try {
    const response = await axios.put(`${API_URL}/${taskId}/status`, { status });
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Delete task
export const deleteTask = async (taskId) => {
  try {
    const response = await axios.delete(`${API_URL}/${taskId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Add comment to task
export const addCommentToTask = async (taskId, commentData) => {
  try {
    const response = await axios.post(`${API_URL}/${taskId}/comment`, commentData);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

const taskService = {
  createTask,
  getProjectTasks,
  getMyTasks,
  updateTask,
  updateTaskStatus,
  deleteTask,
  addCommentToTask
};

export default taskService;