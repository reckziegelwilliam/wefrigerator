-- Route notes: per-route communication thread for volunteers
create table route_note (
  id uuid primary key default gen_random_uuid(),
  route_id uuid references route(id) on delete cascade,
  author_id uuid references profile(user_id) on delete set null,
  body text not null check (char_length(body) <= 500),
  created_at timestamptz default now()
);

create index idx_route_note_route on route_note(route_id, created_at desc);

alter table route_note enable row level security;

create policy "route notes viewable by volunteers and admins"
on route_note for select using (
  exists (
    select 1 from profile p
    where p.user_id = auth.uid()
    and p.role in ('volunteer', 'admin')
  )
);

create policy "volunteers can insert route notes"
on route_note for insert with check (
  exists (
    select 1 from profile p
    where p.user_id = auth.uid()
    and p.role in ('volunteer', 'admin')
  )
);

-- Add handoff_note column to route_assignment for shift handoff context
alter table route_assignment add column handoff_note text;
