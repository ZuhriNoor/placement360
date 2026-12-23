-- Drop duplicate FK between reviews.author_id and public.profiles(id)
-- (live DB already had an FK between reviews and profiles, causing PGRST201)
ALTER TABLE public.reviews
  DROP CONSTRAINT IF EXISTS reviews_author_id_profiles_fkey;
