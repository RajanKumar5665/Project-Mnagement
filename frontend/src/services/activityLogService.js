import axios from 'axios';

const API_URL = 'http://localhost:5000/api/v1/activitylogs';

// Log an activity
export const logActivity = async (activityData) => {
  try {
    const response = await axios.post(`${API_URL}/log`, activityData);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Get activity logs for a project
export const getProjectActivityLogs = async (projectId) => {
  try {
    const response = await axios.get(`${API_URL}/project/${projectId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

const activityLogService = {
  logActivity,
  getProjectActivityLogs
};

export default activityLogService;