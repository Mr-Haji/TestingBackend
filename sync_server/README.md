# MongoDB to Supabase Sync Service

This service provides automated synchronization of data from MongoDB to Supabase PostgreSQL for analytics and reporting purposes.

## Features

- **Incremental Sync**: Only syncs changed data based on timestamps
- **Batch Processing**: Handles large datasets efficiently
- **Error Handling**: Comprehensive retry mechanisms and error recovery
- **Monitoring**: Built-in logging and health checks
- **Cron Integration**: Scheduled daily sync at 4 AM

## Setup

### 1. Install Dependencies

```bash
cd backend/sync_server
npm install
```

### 2. Environment Configuration

Copy the example environment file and configure your settings:

```bash
cp .env.example .env
```

Edit `.env` with your actual configuration:

```env
# MongoDB Configuration
MONGO_URI=mongodb://your-mongo-host:27017/livo

# Supabase Configuration  
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Sync Configuration
SYNC_BATCH_SIZE=1000
SYNC_ENABLED_COLLECTIONS=users,orders,items,transfers,pickups,products
```

### 3. Supabase Database Setup

Create the required tables in your Supabase database. Run these SQL commands in the Supabase SQL editor:

```sql
-- Sync state tracking table
CREATE TABLE sync_state (
  collection_name TEXT PRIMARY KEY,
  last_sync_timestamp TIMESTAMPTZ NOT NULL,
  last_sync_id TEXT,
  total_synced INTEGER DEFAULT 0,
  last_error TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Users table (matches your schema)
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  password_hash TEXT,
  phone TEXT UNIQUE,
  additional_phone TEXT,
  image TEXT,
  role user_role NOT NULL,
  active BOOLEAN DEFAULT TRUE,
  deleted BOOLEAN DEFAULT FALSE,
  identity_verified BOOLEAN DEFAULT FALSE,
  government_id TEXT,
  government_image TEXT,
  is_main_user BOOLEAN DEFAULT FALSE,
  access_restrictions JSONB,
  team_options JSONB,
  created_at TIMESTAMPTZ,
  warehouse_id TEXT,
  events JSONB
);

-- Orders table (matches your schema)  
CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  created TIMESTAMPTZ,
  last_staff_message TIMESTAMPTZ,
  last_client_message TIMESTAMPTZ,
  updated TIMESTAMPTZ,
  awaiting_transfer TIMESTAMPTZ,
  requested TIMESTAMPTZ,
  variable_products BOOLEAN DEFAULT FALSE,
  openable BOOLEAN DEFAULT FALSE,
  deleted BOOLEAN DEFAULT FALSE,
  cost NUMERIC NOT NULL,
  status TEXT NOT NULL,
  reserved BOOLEAN DEFAULT FALSE,
  target_name TEXT,
  target_phone TEXT,
  target_city TEXT,
  target_address TEXT,
  client_id TEXT NOT NULL,
  client_brand_name TEXT,
  client_brand_image TEXT,
  client_user_id TEXT,
  client_user_name TEXT,
  client_user_phone TEXT,
  client_pack TEXT,
  client_upsell BOOLEAN DEFAULT FALSE,
  client_lock_items BOOLEAN DEFAULT FALSE,
  warehouse_id TEXT,
  warehouse_name TEXT,
  warehouse_city TEXT,
  api_version INTEGER,
  events JSONB,
  items JSONB,
  tracked_items JSONB,
  pinners JSONB,
  printers JSONB,
  tags JSONB,
  support_requests JSONB,
  locked_items BOOLEAN DEFAULT FALSE,
  timeline JSONB,
  __v INTEGER
);
```

### 4. Build and Test

```bash
# Build the TypeScript
npm run build

# Test the sync service
npm run dev

# Run health check
npm start health

# Sync specific collection
npm start sync users
```

## Usage

### Manual Sync

Run a full sync manually:
```bash
npm start
```

Sync a specific collection:
```bash
npm start sync orders
```

Check health status:
```bash
npm start health
```

### Automated Sync

The service is integrated with the existing jobs_server cron system and will run automatically at 4 AM daily.

### Monitoring

Check logs in the `logs/` directory:
- `logs/combined.log` - All logs
- `logs/error.log` - Error logs only

## Configuration Options

| Variable | Description | Default |
|----------|-------------|---------|
| `SYNC_BATCH_SIZE` | Records per batch | 1000 |
| `SYNC_MAX_RETRIES` | Max retry attempts | 3 |
| `SYNC_RETRY_DELAY_MS` | Retry delay | 5000ms |
| `SYNC_DAYS_TO_SYNC` | Days to look back | 1 |
| `SYNC_ENABLED_COLLECTIONS` | Collections to sync | users,orders,... |

## Troubleshooting

### Connection Issues
- Verify MongoDB URI is correct and accessible
- Check Supabase URL and service role key
- Ensure network connectivity between services

### Sync Failures
- Check logs in `logs/error.log`
- Verify table schemas match expected format
- Check for data type conversion issues

### Performance Issues
- Reduce `SYNC_BATCH_SIZE` for memory constraints
- Increase batch size for better throughput
- Monitor database performance during sync

## Development

### Adding New Collections

1. Create a transformer in `src/transformers/`
2. Add the collection to `SyncOrchestrator.getCollectionsToSync()`
3. Create the corresponding Supabase table
4. Add to `SYNC_ENABLED_COLLECTIONS`

### Testing

```bash
npm test
```

## Architecture

```
MongoDB → Sync Engine → Data Transformer → Supabase PostgreSQL
    ↓           ↓              ↓                    ↓
  Source    Incremental    Type Conversion    Analytics DB
   Data      Extraction     & Flattening
```

The sync process:
1. Queries MongoDB for records newer than last sync timestamp
2. Transforms nested MongoDB documents to flat PostgreSQL rows
3. Upserts data to Supabase using batch operations
4. Updates sync state for next incremental run
