import { config } from '../config.js';
import { logger } from '../utils/logger.js';

const buildHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Basic ${Buffer.from(`${config.langfuse.publicKey}:${config.langfuse.secretKey}`).toString('base64')}`
});

export const langfuseClient = {
  async track(eventName, payload) {
    if (!config.langfuse.publicKey || !config.langfuse.secretKey) {
      logger.warn('Langfuse credentials missing, skip tracing');
      return { skipped: true };
    }

    try {
      const response = await fetch(`${config.langfuse.host}/api/public/ingest`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({
          type: 'event',
          name: eventName,
          timestamp: new Date().toISOString(),
          payload
        })
      });
      if (!response.ok) {
        const text = await response.text();
        logger.error('Langfuse track failed', { status: response.status, body: text });
        return { error: text, status: response.status };
      }
      return { success: true };
    } catch (error) {
      logger.error('Langfuse track error', { message: error.message });
      return { error: error.message };
    }
  }
};
