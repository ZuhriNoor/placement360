-- 1. Create placed_students table (matches src/integrations/supabase/types.ts)
CREATE TABLE IF NOT EXISTS public.placed_students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  batch TEXT NOT NULL,
  role TEXT,
  package TEXT,
  linkedin_url TEXT,
  img_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ensure optional img_url column exists if placed_students was created earlier without it
ALTER TABLE public.placed_students
  ADD COLUMN IF NOT EXISTS img_url TEXT;

ALTER TABLE public.placed_students ENABLE ROW LEVEL SECURITY;

-- Public read so landing page placement statistics can load
DROP POLICY IF EXISTS "Placed students are viewable by everyone" ON public.placed_students;
CREATE POLICY "Placed students are viewable by everyone"
  ON public.placed_students FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can insert placed students" ON public.placed_students;
CREATE POLICY "Admins can insert placed students"
  ON public.placed_students FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update placed students" ON public.placed_students;
CREATE POLICY "Admins can update placed students"
  ON public.placed_students FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete placed students" ON public.placed_students;
CREATE POLICY "Admins can delete placed students"
  ON public.placed_students FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 2. Add FK from reviews.author_id -> public.profiles(id) so PostgREST joins
--    like profiles(full_name) and profiles(full_name, email) work on fresh DBs
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.reviews'::regclass
      AND confrelid = 'public.profiles'::regclass
      AND contype = 'f'
  ) THEN
    ALTER TABLE public.reviews
      ADD CONSTRAINT reviews_author_id_profiles_fkey
      FOREIGN KEY (author_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
END $$;

-- 3. Admin SELECT policies for pending/rejected review rounds & work details
DROP POLICY IF EXISTS "Admins can view all placement rounds" ON public.placement_rounds;
CREATE POLICY "Admins can view all placement rounds"
  ON public.placement_rounds FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can view all work experience details" ON public.work_experience_details;
CREATE POLICY "Admins can view all work experience details"
  ON public.work_experience_details FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 4. Admin DELETE policy on reviews for moderation
DROP POLICY IF EXISTS "Admins can delete any review" ON public.reviews;
CREATE POLICY "Admins can delete any review"
  ON public.reviews FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 5. Restrict profiles SELECT to authenticated users (avoid exposing emails publicly)
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.profiles;
CREATE POLICY "Authenticated users can view profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);
