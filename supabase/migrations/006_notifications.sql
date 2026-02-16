-- In-app notification system for volunteers
create table notification (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profile(user_id) on delete cascade,
  type text not null check (type in (
    'assignment_reminder',
    'fridge_urgent',
    'route_note',
    'handoff'
  )),
  title text not null,
  body text,
  read boolean default false,
  meta jsonb,
  created_at timestamptz default now()
);

create index idx_notification_user on notification(user_id, read, created_at desc);

alter table notification enable row level security;

create policy "users can view own notifications"
on notification for select using (auth.uid() = user_id);

create policy "users can update own notifications"
on notification for update using (auth.uid() = user_id);

-- Allow server-side inserts (service role bypasses RLS, but for completeness)
create policy "authenticated users can insert notifications"
on notification for insert with check (auth.uid() is not null);
