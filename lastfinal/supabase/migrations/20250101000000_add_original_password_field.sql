-- Add original_password field to credentials table for forgot password functionality
ALTER TABLE public.credentials 
ADD COLUMN original_password TEXT;

-- Update existing records to set original_password to current password
UPDATE public.credentials 
SET original_password = password 
WHERE original_password IS NULL;
