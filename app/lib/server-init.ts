/**
 * Server initialization utilities
 * This file contains functions that should be run during server initialization
 */

import { validateRequiredEnvVars } from './utils/env-validation';
import { logError } from './utils/error-utils';

/**
 * Initialize the server environment
 * This function validates required environment variables and performs other initialization tasks
 */
export function initializeServerEnvironment(): void {
  try {
    // Validate required environment variables
    validateRequiredEnvVars();
    
    // Add other server initialization tasks here
    
    console.log('Server environment initialized successfully');
  } catch (error) {
    logError(error, { context: 'Server initialization' });
    // In a production environment, you might want to exit the process
    // if critical environment variables are missing
    if (process.env.NODE_ENV === 'production') {
      console.error('Critical error during server initialization. Exiting...');
      process.exit(1);
    }
  }
}

// Run initialization when this module is imported
initializeServerEnvironment();