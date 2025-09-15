import { createClient } from '@base44/sdk';
// import { getAccessToken } from '@base44/sdk/utils/auth-utils';

// Create a client with authentication required
export const base44 = createClient({
  appId: "68c38fee4eb1c1d7b2260272", 
  requiresAuth: true // Ensure authentication is required for all operations
});
