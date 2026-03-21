import { toast as sonicToast } from "sonner";

/**
 * Display a success toast notification
 */
export const showSuccess = (message, options = {}) => {
  sonicToast.success(message, {
    duration: 4000,
    ...options,
  });
};

/**
 * Display an error toast notification
 */
export const showError = (message, options = {}) => {
  sonicToast.error(message, {
    duration: 5000,
    ...options,
  });
};

/**
 * Display an info toast notification
 */
export const showInfo = (message, options = {}) => {
  sonicToast.info(message, {
    duration: 4000,
    ...options,
  });
};

/**
 * Display a loading/promise toast
 */
export const showPromise = (promise, messages, options = {}) => {
  return sonicToast.promise(promise, messages, {
    duration: 5000,
    ...options,
  });
};

/**
 * Display a warning toast notification
 */
export const showWarning = (message, options = {}) => {
  sonicToast.warning(message, {
    duration: 4000,
    ...options,
  });
};

/**
 * Dismiss all toasts
 */
export const dismissAll = () => {
  sonicToast.dismiss();
};

export default {
  showSuccess,
  showError,
  showInfo,
  showPromise,
  showWarning,
  dismissAll,
};
