INSERT INTO users (email, name, password_hash, role, is_verified, is_blocked)
VALUES (
    'admin@psp.ru',
    'Администратор',
    crypt('admin' || 'pepper-change-on-yours', gen_salt('bf', 10)),
    'admin',
    true,
    false
)
ON CONFLICT (email) DO UPDATE SET
    role = 'admin',
    password_hash = EXCLUDED.password_hash,
    is_verified = true,
    is_blocked = false;