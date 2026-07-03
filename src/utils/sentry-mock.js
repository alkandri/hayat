/**
 * Simulated Sentry integration for error monitoring
 * Implements secrets scrubbing to prevent leaking passwords to third-party logs
 */
export const initErrorMonitoring = () => {
  // If Sentry was installed, this would be Sentry.init({...})
  window._mockSentry = {
    beforeSend(event, hint) {
      // Add a secrets scrubber to the error monitoring integration
      // stripping any field matching /password|pass|pwd|secret|pin/i
      const scrubbedEvent = JSON.parse(JSON.stringify(event));
      
      const scrubObject = (obj) => {
        if (!obj || typeof obj !== 'object') return;
        
        Object.keys(obj).forEach(key => {
          if (/password|pass|pwd|secret|pin/i.test(key)) {
            obj[key] = '***REDACTED***';
          } else if (typeof obj[key] === 'object') {
            scrubObject(obj[key]);
          }
        });
      };
      
      scrubObject(scrubbedEvent);
      return scrubbedEvent;
    },
    captureException(err, context) {
      const event = { error: err?.message || String(err), context };
      const safeEvent = this.beforeSend(event);
      // Simulate sending to Sentry
      // console.debug('Captured safe exception:', safeEvent);
    }
  };
};
