-- Удаление категории удаляет её товары, а вместе с ними их фото (product_photos), одной операцией.
ALTER TABLE products DROP CONSTRAINT products_category_fk;
ALTER TABLE products ADD CONSTRAINT products_category_fk FOREIGN KEY(category) REFERENCES categories(slug) ON DELETE CASCADE;
CREATE INDEX products_category ON products(category);
