create table deliveries(
 company uuid references companies(id), event text, chat text,
 claimed_at timestamptz default now(), primary key(company,event,chat)
);
alter table deliveries enable row level security;
revoke all on deliveries from anon,authenticated;
grant all on deliveries to service_role;
