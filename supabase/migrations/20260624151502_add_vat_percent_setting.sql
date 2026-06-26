INSERT INTO price_calculator_settings (key, label, value, "group", sort_order)
VALUES ('vat_percent', 'TVA (%)', 21, 'general', 0)
ON CONFLICT (key) DO NOTHING;
