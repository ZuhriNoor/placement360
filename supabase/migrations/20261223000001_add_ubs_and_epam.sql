-- Add UBS (Universal Background Screening) and EPAM Systems
INSERT INTO public.companies (name, slug, website, description)
VALUES
  (
    'UBS',
    'ubs',
    'https://universalbackground.com',
    'Universal Background Screening (UBS) is a leading provider of background screening, drug testing, and verification services.'
  ),
  (
    'EPAM',
    'epam',
    'https://www.epam.com/',
    'EPAM Systems is a global digital platform engineering and software development services company.'
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  website = EXCLUDED.website,
  description = COALESCE(public.companies.description, EXCLUDED.description);
