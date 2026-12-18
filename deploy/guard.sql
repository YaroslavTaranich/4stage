\set ON_ERROR_STOP on
\getenv guard_password GUARD_PASSWORD
\getenv cms_password CMS_PASSWORD
SELECT 'CREATE ROLE lead_writer LOGIN' WHERE NOT EXISTS (
  SELECT FROM pg_roles WHERE rolname = 'lead_writer'
) \gexec
SELECT 'CREATE ROLE payload LOGIN' WHERE NOT EXISTS (
  SELECT FROM pg_roles WHERE rolname = 'payload'
) \gexec
ALTER ROLE lead_writer PASSWORD :'guard_password';
ALTER ROLE payload PASSWORD :'cms_password';
SELECT 'CREATE DATABASE payload OWNER payload' WHERE NOT EXISTS (
  SELECT FROM pg_database WHERE datname = 'payload'
) \gexec
REVOKE CONNECT ON DATABASE payload FROM PUBLIC;
GRANT CONNECT ON DATABASE payload TO payload;
\i /init/lead-limit.sql
GRANT USAGE ON SCHEMA lead_guard TO lead_writer;
GRANT SELECT, INSERT, DELETE, UPDATE ON lead_guard.attempt TO lead_writer;
