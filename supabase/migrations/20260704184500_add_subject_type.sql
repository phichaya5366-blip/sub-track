-- Add subject_type column to subjects table
ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS subject_type TEXT;
