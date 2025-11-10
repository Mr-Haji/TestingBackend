-- Create sync_state table for tracking sync progress
CREATE TABLE IF NOT EXISTS sync_state (
  collection_name TEXT PRIMARY KEY,
  last_sync_timestamp TIMESTAMPTZ NOT NULL,
  last_sync_id TEXT,
  total_synced INTEGER DEFAULT 0,
  last_error TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
