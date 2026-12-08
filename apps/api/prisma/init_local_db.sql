-- Run this as your PostgreSQL superuser (e.g., postgres) if using an existing local PostgreSQL on port 5432:
CREATE USER factori WITH PASSWORD 'factori_dev_password';
CREATE DATABASE factori_quotes OWNER factori;
GRANT ALL PRIVILEGES ON DATABASE factori_quotes TO factori;
