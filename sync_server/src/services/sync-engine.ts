import { dbConnections } from '../config/database';
import { config } from '../config/environment';
import { logger } from '../utils/logger';
import { SyncStateManager } from './sync-state';
import { BaseTransformer } from '../transformers/base';

const TABLE_PRIMARY_KEYS: Record<string, string> = {
  users: '_id',
  orders: 'id',
  items: 'id',
  messages: 'id',
  automessages: '_id',
  pickups: 'id',
  products: 'id',
  purges: 'id',
  support_categories: 'id',
  tickets: 'id',
  transfers: 'id',
  containers: '_id',
  clients: '_id',
  cities: '_id',
  warehouses: '_id',
  countries: 'id',
  adminpayments: '_id',
  apikeys: '_id',
};

export interface SyncResult {
  collection: string;
  success: boolean;
  recordsProcessed: number;
  recordsSynced: number;
  errors: string[];
  duration: number;
  lastSyncId?: string;
}

export class SyncEngine {
  private syncStateManager: SyncStateManager;
  private mongoDb: any;
  private supabase: any;

  /**
   * Get the primary key column name for a given table
   */
  private getPrimaryKey(tableName: string): string {
    return TABLE_PRIMARY_KEYS[tableName] || 'id';
  }

  constructor() {
    this.syncStateManager = new SyncStateManager();
  }

  async initialize(): Promise<void> {
    this.mongoDb = await dbConnections.getMongoDatabase();
    this.supabase = await dbConnections.getSupabaseClient();
    await this.syncStateManager.createSyncStateTable();
  }

  async syncCollection<TSource, TTarget>(
    collectionName: string,
    tableName: string,
    transformer: BaseTransformer<TSource, TTarget>,
    timestampField: string = 'timestamps.created'
  ): Promise<SyncResult> {
    const startTime = Date.now();
    const result: SyncResult = {
      collection: collectionName,
      success: false,
      recordsProcessed: 0,
      recordsSynced: 0,
      errors: [],
      duration: 0
    };

    try {
      logger.info(`Starting sync for collection: ${collectionName}`);

      // Get last sync timestamp
      const lastSyncTimestamp = await this.syncStateManager.getLastSyncTimestamp(collectionName);
      logger.info(`Last sync timestamp for ${collectionName}: ${lastSyncTimestamp.toISOString()}`);

      // Build query for incremental sync
      const query: any = {};
      query[timestampField] = { $gte: lastSyncTimestamp };

      // Get total count for progress tracking
      const totalCount = await this.mongoDb.collection(collectionName).countDocuments(query);
      logger.info(`Found ${totalCount} documents to sync for ${collectionName}`);

      if (totalCount === 0) {
        result.success = true;
        result.duration = Date.now() - startTime;

        // Still update sync state even when no documents to sync
        const newSyncTimestamp = new Date();
        await this.syncStateManager.updateSyncState(
          collectionName,
          newSyncTimestamp,
          0, // totalSynced = 0
          undefined, // no lastSyncId
          undefined // no error
        );

        return result;
      }

      // Process in batches
      let processedCount = 0;
      let syncedCount = 0;
      let lastId: string | undefined;
      const batchSize = config.batchSize;

      while (processedCount < totalCount) {
        const batchStartTime = Date.now();
        
        // Fetch batch
        const cursor = this.mongoDb
          .collection(collectionName)
          .find(query)
          .sort({ _id: 1 })
          .skip(processedCount)
          .limit(batchSize);

        const documents = await cursor.toArray();
        
        if (documents.length === 0) {
          break;
        }

        // Transform batch
        const transformResult = transformer.transformBatch(documents);
        
        if (!transformResult.success || !transformResult.data) {
          result.errors.push(`Transformation failed for batch starting at ${processedCount}`);
          processedCount += documents.length;
          continue;
        }

        // Sync to Supabase
        const batchSyncResult = await this.syncBatchToSupabase(
          tableName, 
          transformResult.data
        );

        processedCount += documents.length;
        syncedCount += batchSyncResult.syncedCount;
        lastId = documents[documents.length - 1]._id;

        if (batchSyncResult.errors.length > 0) {
          result.errors.push(...batchSyncResult.errors);
        }

        const batchDuration = Date.now() - batchStartTime;
        logger.info(`Synced batch for ${collectionName}`, {
          processed: processedCount,
          total: totalCount,
          synced: batchSyncResult.syncedCount,
          duration: batchDuration
        });

        // Small delay to prevent overwhelming the database
        await this.delay(100);
      }

      // Update sync state
      const newSyncTimestamp = new Date();
      await this.syncStateManager.updateSyncState(
        collectionName,
        newSyncTimestamp,
        syncedCount,
        lastId,
        result.errors.length > 0 ? result.errors.join('; ') : undefined
      );

      result.recordsProcessed = processedCount;
      result.recordsSynced = syncedCount;
      result.lastSyncId = lastId;
      result.success = result.errors.length === 0;
      result.duration = Date.now() - startTime;

      logger.info(`Completed sync for ${collectionName}`, {
        recordsProcessed: result.recordsProcessed,
        recordsSynced: result.recordsSynced,
        errors: result.errors.length,
        duration: result.duration
      });

      return result;
    } catch (error) {
      const errorMessage = `Failed to sync collection ${collectionName}: ${error}`;
      logger.error(errorMessage, error);
      result.errors.push(errorMessage);
      result.duration = Date.now() - startTime;
      return result;
    }
  }

  private async syncBatchToSupabase<T>(
    tableName: string,
    records: T[]
  ): Promise<{ syncedCount: number; errors: string[] }> {
    const errors: string[] = [];
    let syncedCount = 0;

    try {
      // Get the primary key column for this table
      const primaryKey = this.getPrimaryKey(tableName);

      logger.debug(`Upserting ${records.length} records to ${tableName} using primary key: ${primaryKey}`);

      // Clean records to remove undefined values and handle schema mismatches
      const cleanedRecords = records.map(record => this.cleanRecord(record));

      // Use upsert to handle both inserts and updates
      const { error } = await this.supabase
        .from(tableName)
        .upsert(cleanedRecords, {
          onConflict: primaryKey,
          ignoreDuplicates: false
        });

      if (error) {
        // If batch fails, try individual records to identify problematic ones
        logger.warn(`Batch upsert failed for ${tableName}, trying individual records: ${error.message}`);
        return await this.syncRecordsIndividually(tableName, cleanedRecords, primaryKey);
      }

      syncedCount = records.length;
      return { syncedCount, errors };
    } catch (error) {
      errors.push(`Batch sync error: ${error}`);
      return { syncedCount: 0, errors };
    }
  }

  private cleanRecord(record: any): any {
    const cleaned: any = {};

    for (const [key, value] of Object.entries(record)) {
      // Skip undefined values
      if (value !== undefined) {
        // Convert null to appropriate defaults for required fields
        if (value === null) {
          // Handle known required fields that can't be null
          if (key === 'events' || key === 'timeline') {
            cleaned[key] = '[]'; // Empty JSON array as string
          } else if (key.endsWith('_at') && key !== 'created_at') {
            // Skip optional timestamp fields that are null
            continue;
          } else {
            cleaned[key] = value;
          }
        } else {
          cleaned[key] = value;
        }
      }
    }

    return cleaned;
  }

  private async syncRecordsIndividually(tableName: string, records: any[], primaryKey: string): Promise<{ syncedCount: number; errors: string[] }> {
    let syncedCount = 0;
    const errors: string[] = [];

    for (const record of records) {
      try {
        const { error } = await this.supabase
          .from(tableName)
          .upsert([record], {
            onConflict: primaryKey,
            ignoreDuplicates: false
          });

        if (error) {
          errors.push(`Failed to sync record ${record[primaryKey]}: ${error.message}`);
          logger.warn(`Skipping problematic record in ${tableName}`, {
            recordId: record[primaryKey],
            error: error.message
          });
        } else {
          syncedCount++;
        }
      } catch (error) {
        errors.push(`Exception syncing record ${record[primaryKey]}: ${error}`);
      }
    }

    return { syncedCount, errors };
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
