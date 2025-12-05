/**
 * Status Service
 * Checks health of backend services
 */

import api from '../lib/api';

class StatusService {
  /**
   * Get status of all backend services
   */
  async getStatus() {
    try {
      const response = await api.get('/status');

      if (response.success) {
        return {
          success: true,
          healthy: response.healthy,
          services: response.services,
        };
      }

      return {
        success: false,
        healthy: false,
        services: null,
      };
    } catch (error) {
      // If we can't reach the gateway at all
      return {
        success: false,
        healthy: false,
        services: {
          gateway: { service: 'gateway', status: 'down', error: error.message },
          auth: { service: 'auth-service', status: 'unknown' },
          course: { service: 'course-service', status: 'unknown' },
          grade: { service: 'grade-service', status: 'unknown' },
        },
      };
    }
  }
}

export default new StatusService();
