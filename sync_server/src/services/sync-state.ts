import { dbConnections } from '../config/database';
import { logger } from '../utils/logger';

export interface SyncState {
  collection_name: string;
  last_sync_timestamp: string;
  last_sync_id?: string;
  total_synced: number;
  last_error?: string;
  updated_at: string;
}

export class SyncStateManager {
  private supabase: any;

  constructor() {
    this.initializeSupabase();
  }

  private async initializeSupabase() {
    this.supabase = await dbConnections.getSupabaseClient();
  }

  async getLastSyncTimestamp(collectionName: string): Promise<Date> {
    try {
      const { data, error } = await this.supabase
        .from('sync_state')
        .select('last_sync_timestamp')
        .eq('collection_name', collectionName)
        .single();

      if (error && error.code !== 'PGRST116') { // Not found is ok
        throw error;
      }

      if (data?.last_sync_timestamp) {
        return new Date(data.last_sync_timestamp);
      }

      // Default to past day sync, unless SYNC_DAYS_TO_SYNC is explicitly configured
      const { config } = await import('../config/environment');
      const daysToSync = process.env.SYNC_DAYS_TO_SYNC ? config.daysToSync : 1;
      const daysAgo = new Date();
      daysAgo.setDate(daysAgo.getDate() - daysToSync);
      return daysAgo;
    } catch (error) {
      logger.error(`Failed to get last sync timestamp for ${collectionName}:`, error);
      // Fallback to 1 day ago
      const oneDayAgo = new Date();
      oneDayAgo.setDate(oneDayAgo.getDate() - 1);
      return oneDayAgo;
    }
  }

  async updateSyncState(
    collectionName: string, 
    lastSyncTimestamp: Date, 
    totalSynced: number,
    lastSyncId?: string,
    error?: string
  ): Promise<void> {
    try {
      const syncState: Partial<SyncState> = {
        collection_name: collectionName,
        last_sync_timestamp: lastSyncTimestamp.toISOString(),
        last_sync_id: lastSyncId,
        total_synced: totalSynced,
        last_error: error || undefined,
        updated_at: new Date().toISOString()
      };

      const { error: upsertError } = await this.supabase
        .from('sync_state')
        .upsert(syncState, { 
          onConflict: 'collection_name',
          ignoreDuplicates: false 
        });

      if (upsertError) {
        throw upsertError;
      }

      logger.info(`Updated sync state for ${collectionName}`, {
        lastSyncTimestamp: lastSyncTimestamp.toISOString(),
        totalSynced,
        lastSyncId
      });
    } catch (error) {
      logger.error(`Failed to update sync state for ${collectionName}:`, error);
      throw error;
    }
  }

  async getAllSyncStates(): Promise<SyncState[]> {
    try {
      const { data, error } = await this.supabase
        .from('sync_state')
        .select('*')
        .order('updated_at', { ascending: false });

      if (error) {
        throw error;
      }

      return data || [];
    } catch (error) {
      logger.error('Failed to get all sync states:', error);
      return [];
    }
  }

  async createSyncStateTable(): Promise<void> {
    try {
      // This will be handled by Supabase migrations, but we can check if table exists
      const { data, error } = await this.supabase
        .from('sync_state')
        .select('count')
        .limit(1);

      if (error && error.code === 'PGRST116') {
        logger.warn('sync_state table does not exist. Please create it in Supabase.');
        // You would need to create this table in Supabase dashboard or via SQL:
        /*
        CREATE TABLE sync_state (
          collection_name TEXT PRIMARY KEY,
          last_sync_timestamp TIMESTAMPTZ NOT NULL,
          last_sync_id TEXT,
          total_synced INTEGER DEFAULT 0,
          last_error TEXT,
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        */
      }
    } catch (error) {
      logger.error('Failed to check sync_state table:', error);
    }
  }
}
