-- 016_seed_spbguap.sql
-- СПбГУАП (ГУАП) в справочник вузов

INSERT INTO universities (name, city)
SELECT 'СПбГУАП', 'Санкт-Петербург'
WHERE NOT EXISTS (
  SELECT 1 FROM universities WHERE name = 'СПбГУАП'
);
