const { Pool } = require('pg');
let pool, ready;
const SCHEMA = `
create table if not exists users (id bigint generated always as identity primary key, email text unique not null, saved jsonb not null default '[]', remind boolean not null default true, unsub text unique not null, created timestamptz not null default now());
alter table users add column if not exists details jsonb;
alter table users add column if not exists pass text;
alter table users add column if not exists name text;
update users set details = details - 'courses' where details ? 'courses';
create table if not exists logins (hash text primary key, email text not null, ip text not null, saved jsonb not null, created timestamptz not null default now());
alter table logins add column if not exists name text, add column if not exists pass text, add column if not exists made_on text;
create table if not exists sessions (hash text primary key, user_id bigint not null references users on delete cascade, expires timestamptz not null);
alter table sessions add column if not exists linked timestamptz;
create table if not exists tries (id bigint generated always as identity primary key, who text not null, ip text not null, created timestamptz not null default now());
create index if not exists tries_who on tries (who, created);
create index if not exists tries_ip on tries (ip, created);
create table if not exists reports (id bigint generated always as identity primary key, programme text not null, text text not null, created timestamptz not null default now());
create table if not exists sent (user_id bigint not null references users on delete cascade, programme text not null, deadline text not null, stage int not null, primary key (user_id, programme, deadline, stage));`;
// Creates the tables on first use. The update deletes the course lists of the old transcript part, and nothing else. The lock stops two servers doing it at once.
async function setup() {
  pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
  pool.on('error', e => console.error('database connection lost:', e.message));
  const c = await pool.connect();
  try { await c.query('begin'); await c.query('select pg_advisory_xact_lock(7201)'); await c.query(SCHEMA); await c.query('commit'); }
  catch (e) { await c.query('rollback').catch(() => {}); throw e; }
  finally { c.release(); }
}
async function query(sql, args) {
  ready ||= setup().catch(e => { ready = null; pool?.end().catch(() => {}); throw e; });
  await ready;
  return (await pool.query(sql, args)).rows;
}
module.exports = { query, close: () => pool?.end() };
