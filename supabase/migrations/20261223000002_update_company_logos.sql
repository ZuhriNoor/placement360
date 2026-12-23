-- Update verified logo URLs for all 18 companies
UPDATE public.companies AS c
SET logo_url = v.logo_url
FROM (
  VALUES
    ('accenture', 'https://www.google.com/s2/favicons?domain=accenture.com&sz=128'),
    ('capgemini', 'https://www.google.com/s2/favicons?domain=capgemini.com&sz=128'),
    ('electrifex', 'https://www.google.com/s2/favicons?domain=electrifex.com&sz=128'),
    ('epam', 'https://www.google.com/s2/favicons?domain=epam.com&sz=128'),
    ('experion', 'https://www.google.com/s2/favicons?domain=experionglobal.com&sz=128'),
    ('federal', 'https://upload.wikimedia.org/wikipedia/commons/8/87/Federal-Bank-Logo_SVG.svg'),
    ('infosys', 'https://www.google.com/s2/favicons?domain=infosys.com&sz=128'),
    ('jandj', 'https://www.google.com/s2/favicons?domain=jandjsourcing.com&sz=128'),
    ('litmus7', 'https://www.google.com/s2/favicons?domain=litmus7.com&sz=128'),
    ('ltimindtree', 'https://icons.duckduckgo.com/ip3/www.ltimindtree.com.ico'),
    ('mitsogo', 'https://www.google.com/s2/favicons?domain=mitsogo.com&sz=128'),
    ('nalashaa', 'https://www.google.com/s2/favicons?domain=nalashaa.com&sz=128'),
    ('quantiphi', 'https://quantiphi.com/favicon.ico'),
    ('smarthms', 'https://www.google.com/s2/favicons?domain=smarthms.in&sz=128'),
    ('soti', 'https://www.google.com/s2/favicons?domain=soti.net&sz=128'),
    ('tcs', 'https://www.google.com/s2/favicons?domain=www.tcs.com&sz=128'),
    ('ubs', 'https://www.google.com/s2/favicons?domain=universalbackground.com&sz=128'),
    ('ustglobal', 'https://www.google.com/s2/favicons?domain=ust.com&sz=128')
) AS v(slug, logo_url)
WHERE c.slug = v.slug;
