// Auth utility functions
export const isTokenValid = () => {
  const token = localStorage.getItem('token');
  const user = localStorage.getItem('user');
  
  if (!token || !user) {
    return false;
  }
  
  try {
    const userData = JSON.parse(user);
    return !!(userData && userData._id);
  } catch {
    return false;
  }
};

export const clearAuthData = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

export const handleAuthError = (error, navigate) => {
  if (error.response?.status === 401) {
    console.log('Authentication expired, redirecting to login...');
    clearAuthData();
    navigate('/login', { replace: true });
    return true;
  }
  return false;
};