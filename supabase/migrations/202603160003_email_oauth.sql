alter type public.email_status add value if not exists 'failed';

alter table public.email_connections
  add column if not exists warmy_mailbox_id integer,
  add column if not exists warmy_state text,
  add column if not exists warmy_temperature integer,
  add column if not exists deliverability_score integer,
  add column if not exists placement_score integer,
  add column if not exists dns_score integer,
  add column if not exists daily_send_limit integer not null default 5,
  add column if not exists emails_sent_today integer not null default 0,
  add column if not exists last_send_count_reset timestamptz not null default timezone('utc', now()),
  add column if not exists warmup_started_at timestamptz,
  add column if not exists last_warmy_sync timestamptz;

update public.email_connections
set daily_send_limit = coalesce(daily_send_limit, 5),
    emails_sent_today = coalesce(emails_sent_today, 0),
    last_send_count_reset = coalesce(last_send_count_reset, timezone('utc', now()));

alter table public.email_connections
  drop constraint if exists email_connections_user_provider_key,
  add constraint email_connections_user_provider_key unique (user_id, provider);

alter table public.outreach_emails
  alter column sent_at set default timezone('utc', now());

update public.outreach_emails
set sent_at = coalesce(sent_at, created_at, timezone('utc', now()))
where sent_at is null;

alter table public.outreach_emails
  alter column sent_at set not null;
