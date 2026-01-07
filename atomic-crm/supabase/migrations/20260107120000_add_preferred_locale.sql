-- Migration: Add preferred_locale column to sales table
-- This allows users to save their language preference

-- Add preferred_locale column with default 'en' (English)
ALTER TABLE "public"."sales" 
ADD COLUMN IF NOT EXISTS "preferred_locale" text NOT NULL DEFAULT 'en';

-- Add a comment explaining the column
COMMENT ON COLUMN "public"."sales"."preferred_locale" IS 'User preferred language locale (en, nl, etc.)';

-- Add check constraint to ensure valid locale values
ALTER TABLE "public"."sales" 
ADD CONSTRAINT "sales_preferred_locale_check" 
CHECK (preferred_locale IN ('en', 'nl'));
