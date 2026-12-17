-- Budget Fresh — 002_seed.sql
-- Realistic Sri Lankan catalogue. All prices in LKR only (never ₹).
-- Run after 001_init.sql: supabase db push / psql -f
-- Product images: placeholder paths under /public/images/products/ — replace
-- with real photos uploaded to Supabase Storage (bucket: product-images).

insert into categories (slug, name_en, name_ta, name_si, sort_order) values
  ('vegetables', 'Fresh Vegetables', 'புதிய காய்கறிகள்', 'නැවුම් එළවළු', 1),
  ('fruits', 'Fresh Fruits', 'புதிய பழங்கள்', 'නැවුම් පලතුරු', 2),
  ('rice-grains', 'Rice & Grains', 'அரிசி & தானியங்கள்', 'සහල් සහ ධාන්‍ය', 3),
  ('grocery-essentials', 'Grocery Essentials', 'மளிகை அத்தியாவசியங்கள்', 'සිල්ලර අත්‍යවශ්‍ය ද්‍රව්‍ය', 4),
  ('household', 'Household Products', 'வீட்டு உபயோகப் பொருட்கள்', 'ගෘහ භාණ්ඩ', 5),
  ('special-offers', 'Special Offers', 'சிறப்பு சலுகைகள்', 'විශේෂ දීමනා', 6)
on conflict (slug) do nothing;

-- Vegetables (per kg unless noted)
insert into products (category_id, slug, name_en, name_ta, unit, market_price, selling_price, stock_quantity, is_special_offer) values
  ((select id from categories where slug='vegetables'), 'red-onions-1kg', 'Red Onions', 'சின்ன வெங்காயம்', '1 kg', 380, 320, 120, false),
  ((select id from categories where slug='vegetables'), 'big-onions-1kg', 'Big Onions', 'பெரிய வெங்காயம்', '1 kg', 260, 220, 150, false),
  ((select id from categories where slug='vegetables'), 'potatoes-1kg', 'Potatoes', 'உருளைக்கிழங்கு', '1 kg', 300, 250, 200, false),
  ((select id from categories where slug='vegetables'), 'carrots-1kg', 'Carrots', 'கேரட்', '1 kg', 420, 350, 80, false),
  ((select id from categories where slug='vegetables'), 'cabbage-1kg', 'Cabbage', 'முட்டைக்கோஸ்', '1 kg', 280, 230, 90, false),
  ((select id from categories where slug='vegetables'), 'tomatoes-1kg', 'Tomatoes', 'தக்காளி', '1 kg', 320, 260, 110, true),
  ((select id from categories where slug='vegetables'), 'green-chillies-250g', 'Green Chillies', 'பச்சை மிளகாய்', '250 g', 180, 140, 60, false),
  ((select id from categories where slug='vegetables'), 'brinjal-1kg', 'Brinjal (Eggplant)', 'கத்தரிக்காய்', '1 kg', 360, 300, 70, false),
  ((select id from categories where slug='vegetables'), 'beans-1kg', 'Green Beans', 'பீன்ஸ்', '1 kg', 480, 400, 65, false),
  ((select id from categories where slug='vegetables'), 'pumpkin-1kg', 'Pumpkin', 'பூசணிக்காய்', '1 kg', 220, 180, 50, false),
  ((select id from categories where slug='vegetables'), 'leeks-1kg', 'Leeks', 'லீக்ஸ்', '1 kg', 340, 280, 55, false),
  ((select id from categories where slug='vegetables'), 'beetroot-1kg', 'Beetroot', 'பீட்ரூட்', '1 kg', 380, 320, 45, false);

-- Fruits
insert into products (category_id, slug, name_en, name_ta, unit, market_price, selling_price, stock_quantity, is_special_offer) values
  ((select id from categories where slug='fruits'), 'bananas-1kg', 'Bananas (Seeni)', 'வாழைப்பழம்', '1 kg', 320, 260, 100, false),
  ((select id from categories where slug='fruits'), 'papaya-1kg', 'Papaya', 'பப்பாளி', '1 kg', 260, 210, 60, false),
  ((select id from categories where slug='fruits'), 'mango-1kg', 'Mango', 'மாம்பழம்', '1 kg', 650, 550, 40, true),
  ((select id from categories where slug='fruits'), 'pineapple-1', 'Pineapple', 'அன்னாசி', '1 pc', 450, 380, 35, false),
  ((select id from categories where slug='fruits'), 'oranges-1kg', 'Oranges', 'ஆரஞ்சு', '1 kg', 780, 680, 50, false),
  ((select id from categories where slug='fruits'), 'woodapple-1', 'Wood Apple', 'விளாம்பழம்', '1 pc', 220, 180, 30, false),
  ((select id from categories where slug='fruits'), 'avocado-1kg', 'Avocado', 'அவகாடோ', '1 kg', 950, 820, 25, false),
  ((select id from categories where slug='fruits'), 'grapes-500g', 'Grapes', 'திராட்சை', '500 g', 720, 620, 30, false);

-- Rice & Grains
insert into products (category_id, slug, name_en, name_ta, unit, market_price, selling_price, stock_quantity, is_special_offer) values
  ((select id from categories where slug='rice-grains'), 'samba-rice-5kg', 'Samba Rice', 'சம்பா அரிசி', '5 kg', 1450, 1290, 80, false),
  ((select id from categories where slug='rice-grains'), 'nadu-rice-5kg', 'Nadu Rice', 'நாடு அரிசி', '5 kg', 1350, 1190, 80, true),
  ((select id from categories where slug='rice-grains'), 'red-rice-5kg', 'Red Rice', 'சிவப்பு அரிசி', '5 kg', 1500, 1350, 60, false),
  ((select id from categories where slug='rice-grains'), 'basmati-rice-1kg', 'Basmati Rice', 'பாஸ்மதி அரிசி', '1 kg', 980, 850, 50, false),
  ((select id from categories where slug='rice-grains'), 'red-dhal-1kg', 'Red Lentils (Dhal)', 'சிவப்பு பருப்பு', '1 kg', 420, 350, 120, false),
  ((select id from categories where slug='rice-grains'), 'chickpeas-1kg', 'Chickpeas', 'கொண்டைக்கடலை', '1 kg', 520, 450, 70, false),
  ((select id from categories where slug='rice-grains'), 'wheat-flour-1kg', 'Wheat Flour', 'கோதுமை மா', '1 kg', 320, 270, 90, false),
  ((select id from categories where slug='rice-grains'), 'sugar-1kg', 'Sugar', 'சீனி', '1 kg', 380, 320, 150, false);

-- Grocery Essentials
insert into products (category_id, slug, name_en, name_ta, unit, market_price, selling_price, stock_quantity, is_special_offer) values
  ((select id from categories where slug='grocery-essentials'), 'coconut-oil-1l', 'Coconut Oil', 'தேங்காய் எண்ணெய்', '1 L', 1450, 1290, 60, false),
  ((select id from categories where slug='grocery-essentials'), 'tea-200g', 'Ceylon Tea', 'தேயிலை', '200 g', 650, 560, 80, false),
  ((select id from categories where slug='grocery-essentials'), 'milk-powder-400g', 'Milk Powder', 'பால் மா', '400 g', 1250, 1150, 70, false),
  ((select id from categories where slug='grocery-essentials'), 'eggs-12', 'Eggs', 'முட்டை', '12 pcs', 720, 640, 100, true),
  ((select id from categories where slug='grocery-essentials'), 'chilli-powder-250g', 'Chilli Powder', 'மிளகாய் தூள்', '250 g', 420, 360, 60, false),
  ((select id from categories where slug='grocery-essentials'), 'turmeric-100g', 'Turmeric Powder', 'மஞ்சள் தூள்', '100 g', 280, 230, 60, false),
  ((select id from categories where slug='grocery-essentials'), 'salt-1kg', 'Salt', 'உப்பு', '1 kg', 220, 180, 150, false);

-- Household
insert into products (category_id, slug, name_en, name_ta, unit, market_price, selling_price, stock_quantity, is_special_offer) values
  ((select id from categories where slug='household'), 'laundry-soap-1', 'Laundry Soap Bar', 'சலவை சோப்', '1 pc', 180, 150, 120, false),
  ((select id from categories where slug='household'), 'dishwashing-liquid-500ml', 'Dishwashing Liquid', 'பாத்திரம் கழுவும் திரவம்', '500 ml', 520, 450, 80, false),
  ((select id from categories where slug='household'), 'toilet-paper-4', 'Toilet Paper', 'டாய்லெட் பேப்பர்', '4 rolls', 680, 590, 60, false),
  ((select id from categories where slug='household'), 'detergent-1kg', 'Washing Powder', 'சலவை தூள்', '1 kg', 780, 680, 70, false),
  ((select id from categories where slug='household'), 'shampoo-200ml', 'Shampoo', 'ஷாம்பு', '200 ml', 950, 820, 50, false);

-- Delivery zones (Colombo-first; extend as the store expands)
insert into delivery_zones (name, districts, max_distance_km) values
  ('Colombo City', ARRAY['Colombo'], 15),
  ('Greater Colombo', ARRAY['Colombo', 'Gampaha'], 30),
  ('Western Province', ARRAY['Colombo', 'Gampaha', 'Kalutara'], 60)
on conflict do nothing;
