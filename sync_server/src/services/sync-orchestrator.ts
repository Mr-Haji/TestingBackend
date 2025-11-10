import { SyncEngine, SyncResult } from './sync-engine';
import { UserTransformer } from '../transformers/users';
import { OrderTransformer } from '../transformers/orders';
import { ItemTransformer } from '../transformers/items';
import { ProductTransformer } from '../transformers/products';
import { TransferTransformer } from '../transformers/transfers';
import { PickupTransformer } from '../transformers/pickups';
import { ContainerTransformer } from '../transformers/containers';
import { CityTransformer } from '../transformers/cities';
import { WarehouseTransformer } from '../transformers/warehouses';
import { TicketTransformer } from '../transformers/tickets';
import { ClientTransformer } from '../transformers/clients';
import { FeesTransformer } from '../transformers/fees';
import { MessageTransformer } from '../transformers/messages';
import { EventTransformer } from '../transformers/events';
import { PaymentTransformer } from '../transformers/payments';
import { NotificationTransformer } from '../transformers/notifications';
import { PurgeTransformer } from '../transformers/purges';
import { CycleTransformer } from '../transformers/cycles';
import { AdminPaymentTransformer } from '../transformers/adminpayments';
import { RunTransformer } from '../transformers/runs';
import { IncidentTransformer } from '../transformers/incidents';
import { VisitTransformer } from '../transformers/visits';
import { TenantTransformer } from '../transformers/tenants';
import { AutoMessageTransformer } from '../transformers/automessages';
import { AutoSMSTransformer } from '../transformers/autosms';
import { BannerTransformer } from '../transformers/banners';
import { SupportCategoryTransformer } from '../transformers/supportcategories';
import { SnapshotTransformer } from '../transformers/snapshots';
import { SystemEventTransformer } from '../transformers/systemevents';
import { ReferrerStatsTransformer } from '../transformers/referrerstats';
import { ApiKeyTransformer } from '../transformers/apikeys';
import { logger } from '../utils/logger';
import { config } from '../config/environment';

export interface SyncJobResult {
  success: boolean;
  totalCollections: number;
  successfulCollections: number;
  failedCollections: number;
  results: SyncResult[];
  duration: number;
  errors: string[];
}

export class SyncOrchestrator {
  private syncEngine: SyncEngine;
  private transformers: Map<string, any>;

  constructor() {
    this.syncEngine = new SyncEngine();
    this.transformers = new Map();
    this.initializeTransformers();
  }

  private initializeTransformers(): void {
    this.transformers.set('users', new UserTransformer());
    this.transformers.set('orders', new OrderTransformer());
    this.transformers.set('items', new ItemTransformer());
    this.transformers.set('products', new ProductTransformer());
    this.transformers.set('transfers', new TransferTransformer());
    this.transformers.set('pickups', new PickupTransformer());
    this.transformers.set('containers', new ContainerTransformer());
    this.transformers.set('cities', new CityTransformer());
    this.transformers.set('warehouses', new WarehouseTransformer());
    this.transformers.set('tickets', new TicketTransformer());
    this.transformers.set('clients', new ClientTransformer());
    this.transformers.set('fees', new FeesTransformer());
    this.transformers.set('messages', new MessageTransformer());
    this.transformers.set('events', new EventTransformer());
    this.transformers.set('payments', new PaymentTransformer());
    this.transformers.set('notifications', new NotificationTransformer());
    this.transformers.set('purges', new PurgeTransformer());
    this.transformers.set('cycles', new CycleTransformer());
    this.transformers.set('adminpayments', new AdminPaymentTransformer());
    this.transformers.set('runs', new RunTransformer());
    this.transformers.set('incidents', new IncidentTransformer());
    this.transformers.set('visits', new VisitTransformer());
    this.transformers.set('tenants', new TenantTransformer());
    this.transformers.set('automessages', new AutoMessageTransformer());
    this.transformers.set('autosms', new AutoSMSTransformer());
    this.transformers.set('banners', new BannerTransformer());
    this.transformers.set('supportcategories', new SupportCategoryTransformer());
    this.transformers.set('snapshots', new SnapshotTransformer());
    this.transformers.set('systemevents', new SystemEventTransformer());
    this.transformers.set('referrerstats', new ReferrerStatsTransformer());
    this.transformers.set('apikeys', new ApiKeyTransformer());
    // All 32 transformers implemented!
  }

  async initialize(): Promise<void> {
    await this.syncEngine.initialize();
    logger.info('Sync orchestrator initialized');
  }

  async runFullSync(): Promise<SyncJobResult> {
    const startTime = Date.now();
    const jobResult: SyncJobResult = {
      success: false,
      totalCollections: 0,
      successfulCollections: 0,
      failedCollections: 0,
      results: [],
      duration: 0,
      errors: []
    };

    try {
      logger.info('Starting full sync job', {
        enabledCollections: config.enabledCollections,
        daysToSync: config.daysToSync
      });

      const collectionsToSync = this.getCollectionsToSync();
      jobResult.totalCollections = collectionsToSync.length;

      for (const { collection, table, transformer, timestampField } of collectionsToSync) {
        try {
          logger.info(`Syncing collection: ${collection} -> ${table}`);
          
          const result = await this.syncEngine.syncCollection(
            collection,
            table,
            transformer,
            timestampField
          );

          jobResult.results.push(result);

          if (result.success) {
            jobResult.successfulCollections++;
            logger.info(`Successfully synced ${collection}`, {
              recordsProcessed: result.recordsProcessed,
              recordsSynced: result.recordsSynced,
              duration: result.duration
            });
          } else {
            jobResult.failedCollections++;
            jobResult.errors.push(`Failed to sync ${collection}: ${result.errors.join(', ')}`);
            logger.error(`Failed to sync ${collection}`, {
              errors: result.errors,
              recordsProcessed: result.recordsProcessed
            });
          }
        } catch (error) {
          jobResult.failedCollections++;
          const errorMessage = `Unexpected error syncing ${collection}: ${error}`;
          jobResult.errors.push(errorMessage);
          logger.error(errorMessage, error);
        }
      }

      jobResult.success = jobResult.failedCollections === 0;
      jobResult.duration = Date.now() - startTime;

      logger.info('Full sync job completed', {
        success: jobResult.success,
        totalCollections: jobResult.totalCollections,
        successfulCollections: jobResult.successfulCollections,
        failedCollections: jobResult.failedCollections,
        duration: jobResult.duration,
        errorCount: jobResult.errors.length
      });

      return jobResult;
    } catch (error) {
      const errorMessage = `Full sync job failed: ${error}`;
      logger.error(errorMessage, error);
      jobResult.errors.push(errorMessage);
      jobResult.duration = Date.now() - startTime;
      return jobResult;
    }
  }

  async syncSingleCollection(collectionName: string): Promise<SyncResult> {
    const collections = this.getCollectionsToSync();
    const collectionConfig = collections.find(c => c.collection === collectionName);

    if (!collectionConfig) {
      throw new Error(`Collection ${collectionName} not found in sync configuration`);
    }

    logger.info(`Syncing single collection: ${collectionName}`);
    
    return await this.syncEngine.syncCollection(
      collectionConfig.collection,
      collectionConfig.table,
      collectionConfig.transformer,
      collectionConfig.timestampField
    );
  }

  private getCollectionsToSync() {
    const collections = [
      {
        collection: 'users',
        table: 'users',
        transformer: this.transformers.get('users'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'orders',
        table: 'orders',
        transformer: this.transformers.get('orders'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'items',
        table: 'items',
        transformer: this.transformers.get('items'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'products',
        table: 'products',
        transformer: this.transformers.get('products'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'transfers',
        table: 'transfers',
        transformer: this.transformers.get('transfers'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'pickups',
        table: 'pickups',
        transformer: this.transformers.get('pickups'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'containers',
        table: 'containers',
        transformer: this.transformers.get('containers'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'cities',
        table: 'cities',
        transformer: this.transformers.get('cities'),
        timestampField: '_id' // Cities don't have timestamps, use _id for ordering
      },
      {
        collection: 'warehouses',
        table: 'warehouses',
        transformer: this.transformers.get('warehouses'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'tickets',
        table: 'tickets',
        transformer: this.transformers.get('tickets'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'clients',
        table: 'clients',
        transformer: this.transformers.get('clients'),
        timestampField: 'date_created'
      },
      {
        collection: 'fees',
        table: 'fees',
        transformer: this.transformers.get('fees'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'messages',
        table: 'messages',
        transformer: this.transformers.get('messages'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'events',
        table: 'events',
        transformer: this.transformers.get('events'),
        timestampField: 'date'
      },
      {
        collection: 'payments',
        table: 'payments',
        transformer: this.transformers.get('payments'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'notifications',
        table: 'notifications',
        transformer: this.transformers.get('notifications'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'purges',
        table: 'purges',
        transformer: this.transformers.get('purges'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'cycles',
        table: 'cycles',
        transformer: this.transformers.get('cycles'),
        timestampField: 'timestamps.started'
      },
      {
        collection: 'adminpayments',
        table: 'adminpayments',
        transformer: this.transformers.get('adminpayments'),
        timestampField: 'timestamps.created'
      },
      {
        collection: 'runs',
        table: 'runs',
        transformer: this.transformers.get('runs'),
        timestampField: 'date_executed'
      },
      {
        collection: 'incidents',
        table: 'incidents',
        transformer: this.transformers.get('incidents'),
        timestampField: 'date'
      },
      {
        collection: 'visits',
        table: 'visits',
        transformer: this.transformers.get('visits'),
        timestampField: '_id'
      },
      {
        collection: 'tenants',
        table: 'tenants',
        transformer: this.transformers.get('tenants'),
        timestampField: '_id'
      },
      {
        collection: 'automessages',
        table: 'automessages',
        transformer: this.transformers.get('automessages'),
        timestampField: 'date_created'
      },
      {
        collection: 'autosms',
        table: 'autosms',
        transformer: this.transformers.get('autosms'),
        timestampField: '_id'
      },
      {
        collection: 'banners',
        table: 'banners',
        transformer: this.transformers.get('banners'),
        timestampField: 'created_at'
      },
      {
        collection: 'supportcategories',
        table: 'support_categories',
        transformer: this.transformers.get('supportcategories'),
        timestampField: 'date_created'
      },
      {
        collection: 'snapshots',
        table: 'snapshots',
        transformer: this.transformers.get('snapshots'),
        timestampField: 'created_at'
      },
      {
        collection: 'systemevents',
        table: 'systemevents',
        transformer: this.transformers.get('systemevents'),
        timestampField: 'timestamp'
      },
      {
        collection: 'referrerstats',
        table: 'referrerstats',
        transformer: this.transformers.get('referrerstats'),
        timestampField: 'date_created'
      },
      {
        collection: 'apikeys',
        table: 'apikeys',
        transformer: this.transformers.get('apikeys'),
        timestampField: 'created_at'
      }
      // All 32 collections implemented!
    ];

    // Filter by enabled collections
    return collections.filter(c =>
      config.enabledCollections.includes(c.collection) &&
      this.transformers.has(c.collection)
    );
  }

  async getHealthStatus(): Promise<any> {
    try {
      const syncStates = await this.syncEngine['syncStateManager'].getAllSyncStates();
      
      return {
        status: 'healthy',
        lastSync: syncStates.length > 0 ? syncStates[0].updated_at : null,
        collections: syncStates.map(state => ({
          collection: state.collection_name,
          lastSync: state.last_sync_timestamp,
          totalSynced: state.total_synced,
          lastError: state.last_error
        }))
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: String(error)
      };
    }
  }
}
