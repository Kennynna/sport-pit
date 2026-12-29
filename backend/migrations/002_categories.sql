CREATE TABLE categories (
 slug text PRIMARY KEY CHECK (slug <> ''),
 name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120)
);
CREATE UNIQUE INDEX categories_name_unique ON categories(lower(name));
INSERT INTO categories(slug,name) VALUES
('protein','Протеины'),
('gainers','Гейнеры'),
('bcaa','BCAA'),
('creatine','Креатин'),
('amino','Аминокислоты'),
('donors','Донаторы азота'),
('carnitine','L-карнитин'),
('preworkout','Предтренировочные комплексы'),
('weight','Жиросжигатели'),
('energy','Энергетики'),
('hydration','Изотоники и углеводы'),
('vitamins','Витамины и минералы'),
('joints','Суставы и связки'),
('wellness','Здоровье и красота'),
('testosterone','Тестобустеры'),
('peptides','Пептиды'),
('other','Другие добавки');
ALTER TABLE products ADD CONSTRAINT products_category_fk FOREIGN KEY(category) REFERENCES categories(slug);
