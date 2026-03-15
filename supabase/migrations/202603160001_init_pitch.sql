create extension if not exists "pgcrypto";

create type public.preview_status as enum ('draft', 'sent', 'feedback_received');
create type public.lead_status as enum ('new', 'pitched', 'converted');
create type public.email_status as enum ('sent', 'delivered', 'opened', 'clicked', 'bounced');

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  business_name text,
  tagline text,
  website_url text,
  linkedin_url text,
  twitter_url text,
  instagram_url text,
  public_email text,
  show_branding boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.client_previews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique,
  client_name text not null,
  original_url text not null,
  template_id text not null default 'corporate-classic',
  scraped_content jsonb,
  processed_schema jsonb,
  brand_colors jsonb,
  status public.preview_status not null default 'draft',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.preview_visits (
  id uuid primary key default gen_random_uuid(),
  preview_id uuid not null references public.client_previews(id) on delete cascade,
  device_type text,
  country text,
  city text,
  referrer text,
  user_agent text,
  ip_hash text,
  session_duration integer,
  visited_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.client_feedback (
  id uuid primary key default gen_random_uuid(),
  preview_id uuid not null references public.client_previews(id) on delete cascade,
  feedback_text text not null,
  client_name text,
  client_email text,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  business_name text not null,
  website_url text,
  email text,
  phone text,
  address text,
  city text,
  category text,
  rating numeric,
  source_query text,
  status public.lead_status not null default 'new',
  preview_id uuid references public.client_previews(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.email_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  email_address text not null,
  access_token text not null,
  refresh_token text,
  token_expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.email_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  subject text not null,
  body_html text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.outreach_emails (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  preview_id uuid not null references public.client_previews(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  recipient_email text not null,
  recipient_name text,
  subject text not null,
  status public.email_status not null default 'sent',
  sent_at timestamptz,
  opened_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

drop trigger if exists client_previews_set_updated_at on public.client_previews;
create trigger client_previews_set_updated_at
  before update on public.client_previews
  for each row execute procedure public.set_updated_at();

drop trigger if exists email_connections_set_updated_at on public.email_connections;
create trigger email_connections_set_updated_at
  before update on public.email_connections
  for each row execute procedure public.set_updated_at();

drop trigger if exists email_templates_set_updated_at on public.email_templates;
create trigger email_templates_set_updated_at
  before update on public.email_templates
  for each row execute procedure public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.client_previews enable row level security;
alter table public.preview_visits enable row level security;
alter table public.client_feedback enable row level security;
alter table public.leads enable row level security;
alter table public.email_connections enable row level security;
alter table public.email_templates enable row level security;
alter table public.outreach_emails enable row level security;

create policy "profiles are owner readable"
  on public.profiles for select
  using (auth.uid() = user_id);

create policy "profiles are owner writable"
  on public.profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "previews are owner readable"
  on public.client_previews for select
  using (auth.uid() = user_id);

create policy "previews are owner writable"
  on public.client_previews for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "public previews are visible to everyone"
  on public.client_previews for select
  using (true);

create policy "visits are owner readable"
  on public.preview_visits for select
  using (
    exists (
      select 1
      from public.client_previews previews
      where previews.id = preview_visits.preview_id
        and previews.user_id = auth.uid()
    )
  );

create policy "visits allow anonymous inserts"
  on public.preview_visits for insert
  with check (true);

create policy "feedback is owner readable"
  on public.client_feedback for select
  using (
    exists (
      select 1
      from public.client_previews previews
      where previews.id = client_feedback.preview_id
        and previews.user_id = auth.uid()
    )
  );

create policy "feedback allow public inserts"
  on public.client_feedback for insert
  with check (true);

create policy "feedback owner updates"
  on public.client_feedback for update
  using (
    exists (
      select 1
      from public.client_previews previews
      where previews.id = client_feedback.preview_id
        and previews.user_id = auth.uid()
    )
  );

create policy "leads are owner only"
  on public.leads for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "email connections are owner only"
  on public.email_connections for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "email templates are owner only"
  on public.email_templates for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "outreach emails are owner only"
  on public.outreach_emails for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('generated-images', 'generated-images', true)
on conflict (id) do nothing;

create policy "avatar uploads are owner only"
  on storage.objects for insert
  with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "avatar reads are public"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "generated image reads are public"
  on storage.objects for select
  using (bucket_id = 'generated-images');
