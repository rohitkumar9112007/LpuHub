-- Run this in your Supabase SQL Editor if the attendance table is not created yet.

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_code text not null,
  subject_name text not null,
  classes_attended integer not null default 0 check (classes_attended >= 0),
  total_classes integer not null default 0 check (total_classes >= classes_attended),
  created_at timestamptz not null default now()
);

alter table public.attendance enable row level security;

create policy "Users can view their own attendance"
  on public.attendance for select
  using (auth.uid() = user_id);

create policy "Users can insert their own attendance"
  on public.attendance for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own attendance"
  on public.attendance for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own attendance"
  on public.attendance for delete
  using (auth.uid() = user_id);
