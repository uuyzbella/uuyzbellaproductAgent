import { config } from '../config.js';
import { logger } from '../utils/logger.js';

const buildHeaders = () => ({
  'Content-Type': 'application/json',
  apikey: config.supabase.serviceRoleKey,
  Authorization: `Bearer ${config.supabase.serviceRoleKey}`,
  Prefer: 'resolution=merge-duplicates'
});

export const supabaseClient = {
  async upsertSnapshot(snapshot) {
    if (!config.supabase.url || !config.supabase.serviceRoleKey) {
      logger.warn('Supabase credentials missing, skip persistence');
      return { skipped: true };
    }

    try {
      const response = await fetch(`${config.supabase.url}/rest/v1/${config.supabase.table}`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(snapshot)
      });

      if (!response.ok) {
        const text = await response.text();
        logger.error('Supabase upsert failed', { status: response.status, body: text });
        return { error: text, status: response.status };
      }
      const data = await response.json();
      return { data };
    } catch (error) {
      logger.error('Supabase upsert error', { message: error.message });
      return { error: error.message };
    }
  }
};
