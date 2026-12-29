CREATE TABLE product_photos (
 id uuid PRIMARY KEY,
 slug text NOT NULL REFERENCES products(slug) ON DELETE CASCADE,
 mime text NOT NULL CHECK(mime IN ('image/png','image/jpeg','image/webp')),
 bytes bytea NOT NULL CHECK(octet_length(bytes) BETWEEN 1 AND 5242880)
);
CREATE INDEX product_photos_slug ON product_photos(slug);
