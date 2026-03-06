-- Full-text search setup for Twitter Clone
-- Run this against your Supabase database (SQL Editor)

-- Add tsvector column to tweets table
ALTER TABLE tweets ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (to_tsvector('english', coalesce(content, ''))) STORED;
CREATE INDEX IF NOT EXISTS idx_tweets_search ON tweets USING GIN (search_vector);

-- Add tsvector column to users table
-- Note: Prisma uses camelCase column names (displayName, not display_name)
ALTER TABLE users ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(username, '') || ' ' || coalesce("displayName", '') || ' ' || coalesce(bio, ''))
  ) STORED;
CREATE INDEX IF NOT EXISTS idx_users_search ON users USING GIN (search_vector);
