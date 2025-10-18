// Global error handler to prevent popup spam
import toast from 'react-hot-toast';

class ErrorHandler {
  constructor() {
    this.recentErrors = new Set();
    this.errorCooldown = 3000; // 3 seconds cooldown
  }

  handleError(error, context = '') {
    const errorKey = `${context}-${error.message || error.toString()}`;
    
    // Prevent duplicate error toasts
    if (this.recentErrors.has(errorKey)) {
      return;
    }

    this.recentErrors.add(errorKey);
    
    // Remove error from cooldown after timeout
    setTimeout(() => {
      this.recentErrors.delete(errorKey);
    }, this.errorCooldown);

    // Handle different error types
    if (error.response?.status === 401) {
      // Auth errors - handle silently (interceptor will redirect)
      console.log('Auth error - handled by interceptor');
      return;
    }

    if (error.code === 'ERR_NETWORK' || error.code === 'ERR_CONNECTION_REFUSED') {
      toast.error('Unable to connect to server. Please check your connection.');
      return;
    }

    if (error.message?.includes('Unable to connect')) {
      toast.error('Connection failed. Please try again.');
      return;
    }

    // Generic error handling
    const message = error.response?.data?.message || error.message || 'An error occurred';
    if (!message.includes('not authorized') && !message.includes('token')) {
      toast.error(message);
    }
  }

  clearErrors() {
    this.recentErrors.clear();
  }
}

export const globalErrorHandler = new ErrorHandler();
export default globalErrorHandler;