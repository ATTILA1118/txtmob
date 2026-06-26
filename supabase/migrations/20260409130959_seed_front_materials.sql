/*
  # Seed Front Materials (Decoruri Fronturi)

  ## Overview
  Inserts all front panel materials (PAL/MDF decoruri) organized in groups
  as shown in the price catalog image.

  ## New Data

  ### Materials (type = 'front')
  All decor colors/textures for cabinet fronts, organized by:
  - GRUPA 0: Alb clasic
  - GRUPA DE PRET 1: Bej, gri, negru, nuc nuante
  - GRUPA DE PRET 2: Alpin, portelan, bej, crem nuante
  - GRUPA DE PRET 3: Stejar, frasin, pin, nuc nuante diverse
  - GRUPA DE PRET 4: Nuc, rosu, verde nuante
  - GRUPA DE PRET 5: Marmura, piatra, galben, verde nuante
  - GRUPA DE PRET 6: Fineline, cobra, frasin, marmura nuante
  - GRUPA DE PRET 7: Feelwood diverse
  - GRUPA DE PRET 8: Feelwood Stejar diverse

  ## Notes
  - price_per_m2 varies by group (0 = cheapest, 8 = most expensive)
  - code = material code from catalog (e.g., W9605M)
  - color_name = descriptive name
  - type = 'front' (only for fronts)
*/

INSERT INTO materials (code, name, color_name, type, price_per_m2, sort_order)
VALUES
-- GRUPA 0 (pret de baza - cel mai ieftin)
('W9605M',  'Alb classic - W9605M',        'Alb clasic',           'front', 45.00,  10),
('W9605T7', 'Alb classic - W9605 ST7',     'Alb clasic ST7',       'front', 45.00,  11),

-- GRUPA DE PRET 1
('U104ST9',    'Alb Alabastru - U104 ST9',           'Alb Alabastru',           'front', 55.00, 20),
('H30435T12',  'Eucalipt maro inchis - H3043 ST12',  'Eucalipt maro inchis',    'front', 55.00, 21),
('H10910ST9',  'Fag Willow - H1091 ST9',             'Fag Willow',              'front', 55.00, 22),
('U708ST9',    'Gri deschis - U708 ST9',             'Gri deschis',             'front', 55.00, 23),
('U961ST7',    'Gri grafit - U961 ST7',              'Gri grafit',              'front', 55.00, 24),
('H1732ST9',   'Mesteacan nisip - H1732 ST9',        'Mesteacan nisip',         'front', 55.00, 25),
('U999ST7',    'Negru - U999 ST7',                   'Negru',                   'front', 55.00, 26),
('H34734ST9',  'Nuc Dijon Natur - H3473 ST9',        'Nuc Dijon natur',         'front', 55.00, 27),
('H1145ST10',  'Stejar Bardolino Natur - H1145 ST10','Stejar Bardolino natur',  'front', 55.00, 28),

-- GRUPA DE PRET 2
('W1000ST9',   'Alb Premium - W1000 ST9',              'Alb Premium',              'front', 65.00, 30),
('H3840ST9',   'Artar Mandal Natur - H3840 ST9',       'Artar Mandal natur',       'front', 65.00, 31),
('U113ST9',    'Bej bumbac - U113 ST9',                'Bej bumbac',               'front', 65.00, 32),
('U156ST9',    'Bej Nisip - U156 ST9',                 'Bej Nisip',                'front', 65.00, 33),
('U216ST9',    'Camel bej - U216 ST9',                 'Camel bej',                'front', 65.00, 34),
('U702ST9',    'Gri casmir - U702 ST9',                'Gri casmir',               'front', 65.00, 35),
('U963ST9',    'Gri diamant - U963 ST9',               'Gri diamant',              'front', 65.00, 36),
('U732ST9',    'Gri praf - U732 ST9',                  'Gri praf',                 'front', 65.00, 37),
('U763ST9',    'Gri sidefat - U763 ST9',               'Gri sidefat',              'front', 65.00, 38),
('V775ST9',    'Gri-alb - V775 ST9',                   'Gri alb',                  'front', 65.00, 39),
('H1277ST9',   'Salcam Lakeland Deschis - H1277 ST9',  'Salcam Lakeland deschis',  'front', 65.00, 40),
('H3395ST12',  'Stejar Corbridge natur - H3395 ST12',  'Stejar Corbridge natur',   'front', 65.00, 41),

-- GRUPA DE PRET 3
('W1100ST9',   'Alb Alpin - W1100 ST9',               'Alb Alpin',                'front', 75.00, 50),
('W1200ST9',   'Alb Portelan - W1200 ST9',             'Alb Portelan',             'front', 75.00, 51),
('H3860ST9',   'Artar dur Champagne - H3860 ST9',      'Artar dur Champagne',      'front', 75.00, 52),
('U115ST9',    'Bej Carat - U115 ST9',                 'Bej Carat',                'front', 75.00, 53),
('U222ST9',    'Bej crem - U222 ST9',                  'Bej crem',                 'front', 75.00, 54),
('H1636ST12',  'Cires Locarno - H1636 ST12',           'Cires Locarno',            'front', 75.00, 55),
('H3012ST22',  'Coco Bolo Natur - H3012 ST22',         'Coco Bolo natur',          'front', 75.00, 56),
('H3450ST22',  'Fleetwood alb - H3450 ST22',           'Fleetwood alb',            'front', 75.00, 57),
('H1225ST12',  'Frasin Trondheim - H1225 ST12',        'Frasin Trondheim',         'front', 75.00, 58),
('U705ST9',    'Gri Angora - U705 ST9',                'Gri Angora',               'front', 75.00, 59),
('U788ST9',    'Gri arctic - U788 ST9',                'Gri arctic',               'front', 75.00, 60),
('F765ST20',   'Gri argintiu perlat - F765 ST20',      'Gri argintiu perlat',      'front', 75.00, 61),
('U968ST9',    'Gri carbune - U968 ST9 Pal Melaminat', 'Gri carbune Pal Melaminat','front', 75.00, 62),
('U767ST9',    'Gri cubanit - U767 ST9',               'Gri cubanit',              'front', 75.00, 63),
('U741ST9',    'Gri lava - U741 ST9',                  'Gri lava',                 'front', 75.00, 64),
('U707ST9',    'Gri matase - U707 ST9',                'Gri matase',               'front', 75.00, 65),
('U780ST9',    'Gri monument - U780 ST9 Pal Melaminat','Gri monument Pal Melaminat','front',75.00, 66),
('U960ST9',    'Gri onix - U960 ST9',                  'Gri onix',                 'front', 75.00, 67),
('U727ST9',    'Gri piatra - U727 ST9',                'Gri piatra',               'front', 75.00, 68),
('U201ST9',    'Gri pietris - U201 ST9',               'Gri pietris',              'front', 75.00, 69),
('U750ST9',    'Gri taupe - U750 ST9',                 'Gri taupe',                'front', 75.00, 70),
('U748ST9',    'Maro trufa - U748 ST9',                'Maro trufa',               'front', 75.00, 71),
('U899ST9',    'Negru fin - U899 ST9',                 'Negru fin',                'front', 75.00, 72),
('H1715ST12',  'Nuc Barona - H1715 ST12',              'Nuc Barona',               'front', 75.00, 73),
('H3430ST22',  'Pin Aland alb - H3430 ST22',           'Pin Aland alb',            'front', 75.00, 74),
('H3433ST22',  'Pin Aland polar - H3433 ST22',         'Pin Aland polar',          'front', 75.00, 75),
('H1487ST22',  'Pin Bramberg - H1487 ST22',            'Pin Bramberg',             'front', 75.00, 76),
('H1401ST22',  'Pin Cascina - H1401 ST22',             'Pin Cascina',              'front', 75.00, 77),
('H3156ST12',  'Stejar Corbridge gri - H3156 ST12',    'Stejar Corbridge gri',     'front', 75.00, 78),
('H3133ST12',  'Stejar Davos maro trufa - H3133 ST12', 'Stejar Davos maro trufa',  'front', 75.00, 79),
('H3131ST12',  'Stejar Davos natur - H3131 ST12',      'Stejar Davos natur',       'front', 75.00, 80),
('H1113ST10',  'Stejar Kansas brun - H1113 ST10',      'Stejar Kansas brun',       'front', 75.00, 81),
('H3398ST12',  'Stejar Kendal cognac - H3398 ST12',    'Stejar Kendal cognac',     'front', 75.00, 82),
('H3318ST10',  'Stejar salbatic natur - H3318 ST10',   'Stejar salbatic natur',    'front', 75.00, 83),
('H1199ST12',  'Stejar Thermo negru-brun - H1199 ST12','Stejar Thermo negru-brun', 'front', 75.00, 84),
('H3157ST12',  'Stejar Vicenza - H3157 ST12',          'Stejar Vicenza',           'front', 75.00, 85),
('U740ST9',    'Taupe inchis - U740 ST9',              'Taupe inchis',             'front', 75.00, 86),

-- GRUPA DE PRET 4
('U525ST9',    'Albastru Delft - U525 ST9',            'Albastru Delft',           'front', 85.00, 90),
('U540ST9',    'Albastru denim - U540 ST9',            'Albastru denim',           'front', 85.00, 91),
('U504ST9',    'Albastru trolez - U504 ST9',           'Albastru trolez',          'front', 85.00, 92),
('U211ST9',    'Bej jamilit - U211 ST9',               'Bej jamilit',              'front', 85.00, 93),
('H3730ST10',  'Hicori natur - H3730 ST10',            'Hicori natur',             'front', 85.00, 94),
('H3710ST12',  'Nuc Carini natur - H3710 ST12',        'Nuc Carini natur',         'front', 85.00, 95),
('H3700ST10',  'Nuc Pacific Natur - H3700 ST10',       'Nuc Pacific Natur',        'front', 85.00, 96),
('H3702ST10',  'Nuc Pacific Tabac - H3702 ST10',       'Nuc Pacific Tabac',        'front', 85.00, 97),
('U325ST9',    'Rose antic - U325 ST9',                'Rose antic',               'front', 85.00, 98),
('U311ST9',    'Rosu burgund - U311 ST9',              'Rosu burgund',             'front', 85.00, 99),
('U321ST9',    'Rosu China - U321 ST9',                'Rosu China',               'front', 85.00, 100),
('H1362ST12',  'Stejar Baronia deschis - H1362 ST12',  'Stejar Baronia deschis',   'front', 85.00, 101),
('H1301ST12',  'Stejar Belmont maro - H1301 ST12',     'Stejar Belmont maro',      'front', 85.00, 102),
('H3303ST10',  'Stejar Hamilton natur - H3303 ST10',   'Stejar Hamilton natur',    'front', 85.00, 103),
('H3170ST12',  'Stejar Kendal natur - H3170 ST12',     'Stejar Kendal natur',      'front', 85.00, 104),
('H3331ST10',  'Stejar Nebraska Natur - H3331 ST10',   'Stejar Nebraska Natur',    'front', 85.00, 105),
('U630ST9',    'Verde lamaie - U630 ST9',              'Verde lamaie',             'front', 85.00, 106),
('F685ST10',   'Acapulco - F685 ST10',                 'Acapulco',                 'front', 85.00, 107),
('W1000ST9-2', 'Alb Premium - W1000 ST9',              'Alb Premium (gr.4)',       'front', 85.00, 108),
('U599ST9',    'Albastru Indigo U599 ST9 Pal Melaminat','Albastru Indigo Pal Melaminat','front',85.00,109),
('U502ST9',    'Albastru-gri - U502 ST9',              'Albastru gri',             'front', 85.00, 110),
('F186ST9',    'Beton Chicago - F186 ST9',             'Beton Chicago',            'front', 85.00, 111),
('F187ST9',    'Beton Chicago gri inchis - F187 ST9',  'Beton Chicago gri inchis', 'front', 85.00, 112),
('U830ST9',    'Caramel nude - U830 ST9',              'Caramel nude',             'front', 85.00, 113),
('H1710ST10',  'Castan Kentucky nisip - H1710 ST10',   'Castan Kentucky nisip',    'front', 85.00, 114),
('U163ST9',    'Galben curry - U163 ST9',              'Galben curry',             'front', 85.00, 115),
('U125ST9',    'Galben nisip - U125 ST9',              'Galben nisip',             'front', 85.00, 116),
('F433ST10',   'In antracit - F433 ST10',              'In antracit',              'front', 85.00, 117),
('F800ST9',    'Marmura Crystal - F800 ST9',           'Marmura Crystal',          'front', 85.00, 118),
('U818ST9',    'Maro inchis - U818 ST9',               'Maro inchis',              'front', 85.00, 119),
('U999ST9',    'Negru - U999 ST9',                     'Negru (gr.4)',             'front', 85.00, 120),
('F206ST9',    'Piatra Grigia negru - F206 ST9',       'Piatra Grigia negru',      'front', 85.00, 121),
('U350ST9',    'Portocaliu Siena - U350 ST9',          'Portocaliu Siena',         'front', 85.00, 122),
('U335ST9',    'Rosu ruginu - U335 ST9',               'Rosu ruginu',              'front', 85.00, 123),
('H1242ST10',  'Salcam Sherman natur - H1242 ST10',    'Salcam Sherman natur',     'front', 85.00, 124),
('H3310ST10',  'Stejar Denver maro trufa ST10 Pal Melaminat','Stejar Denver maro trufa Pal Melaminat','front',85.00,125),
('H2033ST10',  'Stejar Hunton inchis - H2033 ST10',    'Stejar Hunton inchis',     'front', 85.00, 126),
('H3330ST10',  'Stejar Santa Fe Vintage - H3330 ST10', 'Stejar Santa Fe Vintage',  'front', 85.00, 127),
('H3309ST12',  'Stejar Tonsberg maro - H3309 ST12',    'Stejar Tonsberg maro',     'front', 85.00, 128),
('H3305ST12',  'Stejar Tonsberg natur - H3305 ST12',   'Stejar Tonsberg natur',    'front', 85.00, 129),
('H3113ST10',  'Stejar Whiteliver gri maro - H3113 ST10','Stejar Whiteliver gri maro','front',85.00,130),
('H3312ST10',  'Stejar Whiteliver nisip - H3312 ST10', 'Stejar Whiteliver nisip',  'front', 85.00, 131),
('F416ST10',   'Textil bej - F416 ST10 Pal Melaminat', 'Textil bej Pal Melaminat', 'front', 85.00, 132),
('U699ST9',    'Verde brad - U699 ST9',                'Verde brad',               'front', 85.00, 133),
('U604ST9',    'Verde eucalipt - U604 ST9',            'Verde eucalipt',           'front', 85.00, 134),
('U636ST9',    'Verde Fjord - U636 ST9',               'Verde Fjord',              'front', 85.00, 135),
('U665ST9',    'Verde piatra - U665 ST9',              'Verde piatra',             'front', 85.00, 136),
('U638ST9',    'Verde salive - U638 ST9',              'Verde salive',             'front', 85.00, 137),

-- GRUPA DE PRET 6
('F255T76',    'Acapulco - F255 T76',                  'Acapulco',                 'front', 105.00, 150),
('F323ST20',   'Cobra bronz - F323 ST20',              'Cobra bronz',              'front', 105.00, 151),
('H3195ST6',   'Fineline alb - H3195 ST6',             'Fineline alb',             'front', 105.00, 152),
('H3198ST19',  'Fineline gri inchis - H3198 ST19',     'Fineline gri inchis',      'front', 105.00, 153),
('H3197ST19',  'Fineline gri mediu - H3197 ST19',      'Fineline gri mediu',       'front', 105.00, 154),
('H3190ST19',  'Fineline metalic antracit - H3190 ST19','Fineline metalic antracit','front', 105.00, 155),
('H1226ST19',  'Frasin Sevilla - H1226 ST19',          'Frasin Sevilla',           'front', 105.00, 156),
('F243T76',    'Marmura Candela gri deschis - F243 T76','Marmura Candela gri deschis','front',105.00,157),
('F528ST20',   'Metal perlat bronz - F528 ST20',       'Metal perlat bronz',       'front', 105.00, 158),
('H1714ST19',  'Nuc Lincoln - H1714 ST19',             'Nuc Lincoln',              'front', 105.00, 159),
('H1307ST19',  'Stejar Navarro - H1307 ST19',          'Stejar Navarro',           'front', 105.00, 160),
('H3146ST19',  'Stejar Lorenzo gri bej - H3146 ST19',  'Stejar Lorenzo gri bej',   'front', 105.00, 161),
('H3003ST19',  'Stejar Norwich - H3003 ST19',          'Stejar Norwich',           'front', 105.00, 162),
('H3152ST19',  'Stejar Vicenza gri decolorat - H3152 ST19','Stejar Vicenza gri decolorat','front',105.00,163),
('W1000ST9-6', 'Alb Premium - W1000 ST9',              'Alb Premium (gr.6)',       'front', 105.00, 164),

-- GRUPA DE PRET 7 (Feelwood)
('H1250ST36',  'Feelwood Frasin Navarra - H1250 ST36', 'Feelwood Frasin Navarra',  'front', 120.00, 170),
('U998ST38',   'Feelwood Negru fumuriu - U998 ST38',   'Feelwood Negru fumuriu',   'front', 120.00, 171),
('H3154ST36',  'Feelwood Stejar Charleston maro inchis - H3154 ST36','Feelwood Stejar Charleston maro inchis','front',120.00,172),
('H1468ST37',  'Feelwood Stejar Kastamento maro - H1468 ST37','Feelwood Stejar Kastamento maro','front',120.00,173),

-- GRUPA DE PRET 8 (Feelwood Stejar diverse)
('H1386T40',   'Feelwood Stejar Casella maro - H1386 T40',          'Feelwood Stejar Casella maro',          'front', 135.00, 180),
('H1385T40',   'Feelwood Stejar Casella natur - H1385 T40',         'Feelwood Stejar Casella natur',         'front', 135.00, 181),
('H1367T40',   'Feelwood Stejar Casella natur deschis - H1367 T40', 'Feelwood Stejar Casella natur deschis', 'front', 135.00, 182),
('H3592ST28',  'Feelwood Stejar Davenport natur deschis - H3592 ST28','Feelwood Stejar Davenport natur deschis','front',135.00,183),
('H3095ST28',  'Feelwood Stejar Gladstone Nisip - H3095 ST28',      'Feelwood Stejar Gladstone Nisip',       'front', 135.00, 184),
('H3325ST28',  'Feelwood Stejar Gladstone Tabac - H3325 ST28',      'Feelwood Stejar Gladstone Tabac',       'front', 135.00, 185),
('H1763ST37',  'Feelwood Stejar Halifax alb - H1763 ST37',          'Feelwood Stejar Halifax alb',           'front', 135.00, 186),
('H1765ST37',  'Feelwood Stejar Halifax cositor - H1765 ST37',      'Feelwood Stejar Halifax cositor',       'front', 135.00, 187),
('H1180ST37',  'Feelwood Stejar Halifax natur - H1180 ST37',        'Feelwood Stejar Halifax natur',         'front', 135.00, 188),
('H1181ST37',  'Feelwood Stejar Halifax tabac - H1181 ST37',        'Feelwood Stejar Halifax tabac',         'front', 135.00, 189),
('H1235ST37',  'Feelwood Stejar Sherman antracit - H1235 ST37',     'Feelwood Stejar Sherman antracit',      'front', 135.00, 190),
('H1346ST32',  'Feelwood Stejar Sherman maro cognac - H1346 ST32',  'Feelwood Stejar Sherman maro cognac',   'front', 135.00, 191)
ON CONFLICT DO NOTHING;
