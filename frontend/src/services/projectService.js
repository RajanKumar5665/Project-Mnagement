import axios from 'axios';

const API_URL = 'http://localhost:5000/api/v1/projects';

// Create a new project
export const createProject = async (projectData) => {
  try {
    const response = await axios.post(`${API_URL}/create`, projectData);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Get all projects for the logged-in user
export const getUserProjects = async () => {
  try {
    const response = await axios.get(`${API_URL}/user-projects`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Get a specific project by ID
export const getProjectById = async (projectId) => {
  try {
    const response = await axios.get(`${API_URL}/${projectId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Delete a project by ID
export const deleteProject = async (projectId) => {
  try {
    const response = await axios.delete(`${API_URL}/${projectId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

const projectService = {
  createProject,
  getUserProjects,
  getProjectById,
  deleteProject
};

export default projectService;