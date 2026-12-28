-- Shared storage for profiles, saved schemes and eligibility results.
create table if not exists session_data (session_id text primary key, data jsonb not null);
