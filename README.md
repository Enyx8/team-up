Инструкция как деплоить у себя:

Нужны: Git, Docker Desktop, Python 3.12+ (с пакетами проекта), Node.js 20+.
1. Репозиторий
 team-up, ветка main:
git clone https://github.com/Enyx8/team-up.git
cd team-up
git checkout main
Сейчас это один и тот же код.
2. Секреты
Copy-Item .env.example .env
В .env выставь один и тот же пароль в POSTGRES_PASSWORD и в DATA_BASE_URL (в примере они разные — так оставлять нельзя).
Добавь длинный SECRET_KEY (без него API не стартует). Не коммить .env.
Пример строки бэкенда:
DATA_BASE_URL=postgresql+psycopg://postgres:ТВОЙ_ПАРОЛЬ@127.0.0.1:5433/dream_team_db
Порт 5433, не 5432.
3. База
docker compose up -d
docker compose ps
Контейнер dream_team_db должен быть healthy.
 SQL из database/migrations/ сам выполняется только при первом создании тома. Если база уже была — накати новые файлы вручную (с хоста, PowerShell):
Get-Content -Raw database/migrations/012_add_github_to_users.sql | docker exec -i dream_team_db psql -U postgres -d dream_team_db
Get-Content -Raw database/migrations/013_add_github_to_listings.sql | docker exec -i dream_team_db psql -U postgres -d dream_team_db
Get-Content -Raw database/migrations/014_seed_github_urls.sql | docker exec -i dream_team_db psql -U postgres -d dream_team_db
Если колонка уже есть, 012/013 выдадут ошибку — это нормально, пропускай.
 Либо database/migrate.sh с DB_PORT=5433 (скрипт по умолчанию ходит на 5432).
4. Бэкенд
Из папки backend/:
cd backend
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
Проверка: http://127.0.0.1:8000/health → {"health":"ok"}
 Swagger: http://127.0.0.1:8000/docs
Сиды с $2b$12$dummyhash нельзя использовать для входа. Регистрируйся через сайт или POST /users.
5. Фронт
Другой терминал, папка frontend/:
cd frontend
npm install
npm run dev
Сайт: http://localhost:5173/
 Каталог ходит на http://127.0.0.1:8000. Оба процесса должны быть запущены.
6. Как проверить, что всё живое
Каталог без ошибки «API на порту 8000».
«Зарегистрироваться»: имя, email вроде name@mail.ru, пароль ≥ 8. Человек появляется в таблице users.
«Создать анкету» → опубликовать → карточка в нужной вкладке и строка в listings.
