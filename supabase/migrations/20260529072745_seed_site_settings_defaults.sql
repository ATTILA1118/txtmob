/*
  # Seed default site settings

  ## Summary
  Inserts all editable site settings with their default values.
  Groups: contact, hero, promo, general, footer
*/

INSERT INTO site_settings (key, label, value, "group") VALUES

-- Contact
('contact_address',   'Adresă',              'Str. Mobilei 15, București, România', 'contact'),
('contact_phone',     'Telefon',             '+40 21 123 4567',                     'contact'),
('contact_email',     'Email',               'contact@mobilaro.ro',                  'contact'),
('contact_schedule',  'Program (linie 1)',   'Lun–Vin: 9:00–18:00',                 'contact'),
('contact_schedule2', 'Program (linie 2)',   'Sâm: 10:00–15:00',                    'contact'),
('contact_facebook',  'Link Facebook',       '#',                                    'contact'),
('contact_instagram', 'Link Instagram',      '#',                                    'contact'),

-- General / brand
('brand_name',        'Numele brandului',    'MobilaRO',                             'general'),
('brand_tagline',     'Tagline footer',      'Mobilă de calitate premium pentru casa ta. Corpuri de mobilă cu design modern, fabricate din materiale durabile și sustenabile.', 'general'),

-- Hero (home page)
('hero_title_1',      'Hero – titlu (rând 1)',      'Mobilă modulară',                                                              'hero'),
('hero_title_accent', 'Hero – titlu (cuvânt accent)', 'configurabilă',                                                             'hero'),
('hero_title_2',      'Hero – titlu (rând 2)',      'pentru toate spațiile, cu peste 150 de culori și decoruri de fronturi',        'hero'),
('hero_subtitle',     'Hero – subtitlu',            'Descoperă corpurile noastre de mobilă — proiectate și executate cu precizie, fabricate din materiale sustenabile de înaltă calitate.', 'hero'),
('hero_badge_1_title','Hero – avantaj 1 titlu',     'Livrare gratuită local și împrejurimi',   'hero'),
('hero_badge_1_sub',  'Hero – avantaj 1 detaliu',   'Comenzi peste 1000 RON',                  'hero'),
('hero_badge_2_title','Hero – avantaj 2 titlu',     'Garanție 3 ani',                           'hero'),
('hero_badge_2_sub',  'Hero – avantaj 2 detaliu',   'La toate produsele',                       'hero'),
('hero_badge_3_title','Hero – avantaj 3 titlu',     'Consultanță gratuită',                     'hero'),
('hero_badge_3_sub',  'Hero – avantaj 3 detaliu',   'Suntem aici să te ajutăm',                 'hero'),

-- Promo section
('promo_eyebrow',     'Promo – subtitlu mic',        'De ce să alegi MobilaRO',                                       'promo'),
('promo_title',       'Promo – titlu',               'Calitate premium la un preț corect',                             'promo'),
('promo_body',        'Promo – paragraf',            'Fiecare produs din colecția noastră este fabricat cu atenție la detalii, folosind materiale certificate și tehnici moderne de producție. Investiția ta în mobilă durabilă merită un partener de încredere.', 'promo'),
('promo_feat_1_title','Promo – avantaj 1 titlu',     'Materiale certificate',                                          'promo'),
('promo_feat_1_desc', 'Promo – avantaj 1 descriere', 'Lemn FSC, PAL E1 și tapițerii eco-friendly',                    'promo'),
('promo_feat_2_title','Promo – avantaj 2 titlu',     'Producție responsabilă',                                         'promo'),
('promo_feat_2_desc', 'Promo – avantaj 2 descriere', 'Procese sustenabile și amprenta carbon redusă',                 'promo'),
('promo_feat_3_title','Promo – avantaj 3 titlu',     'Serviciu de montaj',                                             'promo'),
('promo_feat_3_desc', 'Promo – avantaj 3 descriere', 'Echipă profesionistă, montaj rapid și curat',                   'promo')

ON CONFLICT (key) DO NOTHING;
