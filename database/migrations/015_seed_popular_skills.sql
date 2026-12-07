-- Справочник популярных языков и стека для каталога и формы анкеты.
-- Схлопывает дубли имён из 010/011, затем добавляет недостающие навыки.

-- 1. Перенаправить связи на минимальный id среди дублей имени
WITH keep AS (
    SELECT MIN(id) AS keep_id, name
    FROM skills
    GROUP BY name
    HAVING COUNT(*) > 1
), dups AS (
    SELECT s.id AS drop_id, k.keep_id
    FROM skills s
    JOIN keep k ON k.name = s.name AND s.id <> k.keep_id
)
UPDATE listing_skills ls
SET skill_id = d.keep_id
FROM dups d
WHERE ls.skill_id = d.drop_id
  AND NOT EXISTS (
      SELECT 1
      FROM listing_skills x
      WHERE x.listing_id = ls.listing_id
        AND x.skill_id = d.keep_id
  );

WITH keep AS (
    SELECT MIN(id) AS keep_id, name
    FROM skills
    GROUP BY name
    HAVING COUNT(*) > 1
), dups AS (
    SELECT s.id AS drop_id, k.keep_id
    FROM skills s
    JOIN keep k ON k.name = s.name AND s.id <> k.keep_id
)
DELETE FROM listing_skills ls
USING dups d
WHERE ls.skill_id = d.drop_id;

WITH keep AS (
    SELECT MIN(id) AS keep_id, name
    FROM skills
    GROUP BY name
    HAVING COUNT(*) > 1
), dups AS (
    SELECT s.id AS drop_id, k.keep_id
    FROM skills s
    JOIN keep k ON k.name = s.name AND s.id <> k.keep_id
)
UPDATE user_skills us
SET skill_id = d.keep_id
FROM dups d
WHERE us.skill_id = d.drop_id
  AND NOT EXISTS (
      SELECT 1
      FROM user_skills x
      WHERE x.user_id = us.user_id
        AND x.skill_id = d.keep_id
  );

WITH keep AS (
    SELECT MIN(id) AS keep_id, name
    FROM skills
    GROUP BY name
    HAVING COUNT(*) > 1
), dups AS (
    SELECT s.id AS drop_id, k.keep_id
    FROM skills s
    JOIN keep k ON k.name = s.name AND s.id <> k.keep_id
)
DELETE FROM user_skills us
USING dups d
WHERE us.skill_id = d.drop_id;

DELETE FROM skills s
WHERE s.id NOT IN (
    SELECT MIN(id) FROM skills GROUP BY name
);

CREATE UNIQUE INDEX IF NOT EXISTS skills_name_key ON skills (name);

-- 2. Категории существующих строк — как в группах на фронте
UPDATE skills SET category = 'Языки' WHERE name IN ('Python', 'Go', 'TypeScript');
UPDATE skills SET category = 'Фронтенд' WHERE name IN ('React');
UPDATE skills SET category = 'Бэкенд' WHERE name IN ('Node.js');
UPDATE skills SET category = 'Мобильная разработка' WHERE name IN ('Flutter');
UPDATE skills SET category = 'Базы данных' WHERE name IN ('PostgreSQL');
UPDATE skills SET category = 'Аналитика и ML' WHERE name IN ('Machine Learning');
UPDATE skills SET category = 'Дизайн' WHERE name IN ('Figma', 'Product');

-- 3. Новые навыки (имена совпадают с STACK_GROUPS на фронте)
INSERT INTO skills (name, category)
SELECT v.name, v.category
FROM (
    VALUES
        ('JavaScript', 'Языки'),
        ('TypeScript', 'Языки'),
        ('Java', 'Языки'),
        ('C#', 'Языки'),
        ('C++', 'Языки'),
        ('C', 'Языки'),
        ('Rust', 'Языки'),
        ('PHP', 'Языки'),
        ('Ruby', 'Языки'),
        ('Kotlin', 'Языки'),
        ('Swift', 'Языки'),
        ('Dart', 'Языки'),
        ('Scala', 'Языки'),
        ('Elixir', 'Языки'),
        ('Haskell', 'Языки'),
        ('Lua', 'Языки'),
        ('R', 'Языки'),
        ('MATLAB', 'Языки'),
        ('Vue', 'Фронтенд'),
        ('Angular', 'Фронтенд'),
        ('Next.js', 'Фронтенд'),
        ('Svelte', 'Фронтенд'),
        ('HTML/CSS', 'Фронтенд'),
        ('Tailwind CSS', 'Фронтенд'),
        ('Redux', 'Фронтенд'),
        ('Django', 'Бэкенд'),
        ('FastAPI', 'Бэкенд'),
        ('Flask', 'Бэкенд'),
        ('Spring', 'Бэкенд'),
        ('NestJS', 'Бэкенд'),
        ('Express', 'Бэкенд'),
        ('Laravel', 'Бэкенд'),
        ('.NET', 'Бэкенд'),
        ('Ruby on Rails', 'Бэкенд'),
        ('React Native', 'Мобильная разработка'),
        ('SwiftUI', 'Мобильная разработка'),
        ('Jetpack Compose', 'Мобильная разработка'),
        ('MySQL', 'Базы данных'),
        ('MongoDB', 'Базы данных'),
        ('Redis', 'Базы данных'),
        ('SQLite', 'Базы данных'),
        ('Elasticsearch', 'Базы данных'),
        ('ClickHouse', 'Базы данных'),
        ('Oracle', 'Базы данных'),
        ('PyTorch', 'Аналитика и ML'),
        ('TensorFlow', 'Аналитика и ML'),
        ('Pandas', 'Аналитика и ML'),
        ('Spark', 'Аналитика и ML'),
        ('Data Science', 'Аналитика и ML'),
        ('scikit-learn', 'Аналитика и ML'),
        ('NLP', 'Аналитика и ML'),
        ('Docker', 'DevOps'),
        ('Kubernetes', 'DevOps'),
        ('Linux', 'DevOps'),
        ('Git', 'DevOps'),
        ('AWS', 'DevOps'),
        ('CI/CD', 'DevOps'),
        ('Nginx', 'DevOps'),
        ('Terraform', 'DevOps'),
        ('GitHub Actions', 'DevOps'),
        ('UX/UI', 'Дизайн'),
        ('Photoshop', 'Дизайн'),
        ('Illustrator', 'Дизайн'),
        ('Playwright', 'QA'),
        ('Selenium', 'QA'),
        ('Postman', 'QA'),
        ('Jest', 'QA'),
        ('Cypress', 'QA')
) AS v(name, category)
WHERE NOT EXISTS (
    SELECT 1 FROM skills s WHERE s.name = v.name
);
