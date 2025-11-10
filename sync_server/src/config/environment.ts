import dotenv from 'dotenv';
import { logger } from '../utils/logger';

// Load environment variables
dotenv.config();

export interface SyncConfig {
  mongoUri: string;
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  batchSize: number;
  maxRetries: number;
  retryDelayMs: number;
  syncIntervalHours: number;
  daysToSync: number;
  enabledCollections: string[];
}

export const config: SyncConfig = {
  mongoUri: process.env.MONGO_URI || '',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  batchSize: parseInt(process.env.SYNC_BATCH_SIZE || '1000'),
  maxRetries: parseInt(process.env.SYNC_MAX_RETRIES || '3'),
  retryDelayMs: parseInt(process.env.SYNC_RETRY_DELAY_MS || '5000'),
  syncIntervalHours: parseInt(process.env.SYNC_INTERVAL_HOURS || '24'),
  daysToSync: parseInt(process.env.SYNC_DAYS_TO_SYNC || '1'),
  enabledCollections: (process.env.SYNC_ENABLED_COLLECTIONS || 'users,orders,items,products,transfers,pickups,containers,cities,warehouses,tickets,clients,fees,messages,events,payments,notifications,purges,cycles,adminpayments,runs,incidents,visits,tenants,automessages,autosms,banners,supportcategories,snapshots,systemevents,referrerstats,apikeys').split(',')
};

export function validateConfig(): void {
  const required = [
    'mongoUri',
    'supabaseUrl', 
    'supabaseServiceRoleKey'
  ];

  const missing = required.filter(key => !config[key as keyof SyncConfig]);
  
  if (missing.length > 0) {
    const error = `Missing required environment variables: ${missing.join(', ')}`;
    logger.error(error);
    throw new Error(error);
  }

  logger.info('Configuration validated successfully', {
    batchSize: config.batchSize,
    maxRetries: config.maxRetries,
    daysToSync: config.daysToSync,
    enabledCollections: config.enabledCollections
  });
}

export default config;
