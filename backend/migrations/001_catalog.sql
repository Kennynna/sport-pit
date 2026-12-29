CREATE TABLE IF NOT EXISTS products (
 slug text PRIMARY KEY, title text NOT NULL CHECK (trim(title) <> ''),
 brand text NOT NULL, category text NOT NULL, subcategory text, gender text NOT NULL CHECK(gender IN ('M','F','U')),
 price numeric CHECK(price >= 0), sale_price numeric CHECK(price IS NOT NULL AND sale_price >= 0 AND sale_price < price OR sale_price IS NULL),
 form text CHECK(form IN ('таблетки','капсулы','порошок','жидкость','еда')),
 description text NOT NULL DEFAULT '', images text[] NOT NULL DEFAULT '{}',
 active boolean NOT NULL DEFAULT true, attributes jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(attributes)='object'),
 legacy_attributes jsonb NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS products_brand ON products(brand);
CREATE INDEX IF NOT EXISTS products_form ON products(form);
CREATE INDEX IF NOT EXISTS products_weight ON products(((attributes->'weight'->>'base')::numeric));
CREATE INDEX IF NOT EXISTS products_flavor ON products(lower(attributes->>'flavor'));
