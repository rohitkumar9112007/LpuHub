-- Run this in your Supabase SQL Editor if the laundry_logs table is not created yet.

create table if not exists public.laundry_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  bag_number text not null,
  items_summary text not null,
  total_clothes integer not null check (total_clothes > 0),
  status text not null default 'Dropped' check (status in ('Dropped', 'Washing', 'Ready')),
  created_at timestamptz not null default now()
);

alter table public.laundry_logs enable row level security;

create policy "Users can view their own laundry logs"
  on public.laundry_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert their own laundry logs"
  on public.laundry_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own laundry logs"
  on public.laundry_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own laundry logs"
  on public.laundry_logs for delete
  using (auth.uid() = user_id);
