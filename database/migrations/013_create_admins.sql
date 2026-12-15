-- 013_create_admins.sql
-- Таблица для администраторов (ссылается на обычных пользователей)

CREATE TABLE admins (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);