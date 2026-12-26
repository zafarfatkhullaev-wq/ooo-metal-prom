create table companies(id uuid primary key, name text not null, revision bigint not null default 0, created_at timestamptz default now());
create table memberships(company uuid references companies(id), person uuid primary key);
create index membership_company on memberships(company);
create table entries(
 company uuid references companies(id), id text not null, kind text not null,
 data jsonb not null, created_at timestamptz default now(), primary key(company,id),
 check(data->>'id'=id and data->>'kind'=kind),
 check(kind <> 'ledger' or (data->>'amount')::numeric <> 0),
 check(kind <> 'roll' or (data->>'left')::numeric >= (data->>'reserved')::numeric)
);
create index entries_type on entries(company,kind,(data->>'date'));
create unique index roll_number on entries(company,(data->>'name')) where kind='roll';
create unique index price_key on entries(company,(data->>'key')) where kind='price';
create unique index invitation on entries((data->>'hash')) where kind='invite';
create table changes(company uuid references companies(id), revision bigint, request uuid, actor uuid not null, action text not null, records text[] not null, stamp timestamptz default now(),primary key(company,revision),unique(company,request));
create function erp_protect() returns trigger language plpgsql as $$
begin raise exception 'immutable'; end $$;
create trigger lock_entries before update or delete on entries for each row when (old.kind in ('ledger','movement','production','history','payment','attendance','pay','service','rate','quote')) execute function erp_protect();
create trigger lock_changes before update or delete on changes for each row execute function erp_protect();
create function erp_snapshot(cid uuid) returns jsonb language sql stable as $$
 select jsonb_build_object('id',id,'name',name,'rev',revision,'rows',coalesce((select jsonb_agg(data order by created_at,id) from entries where company=cid),'[]')) from companies where id=cid
$$;
create function erp_commit(cid uuid,expected bigint,uid uuid,rid uuid,op text,title text,batch jsonb) returns bigint language plpgsql as $$
declare n bigint; item jsonb;
begin
 if op='create' then insert into companies(id,name) values(cid,title); end if;
 select revision into n from companies where id=cid for update;
 if exists(select 1 from changes where company=cid and request=rid and actor=uid) then return n; end if;
 if n is null or n<>expected then raise exception 'stale'; end if;
 if op in ('create','join') then insert into memberships values(cid,uid);
 elsif not exists(select 1 from memberships where person=uid and company=cid) then raise exception 'denied'; end if;
 for item in select * from jsonb_array_elements(batch) loop
 insert into entries(company,id,kind,data) values(cid,item->>'id',item->>'kind',item)
 on conflict(company,id) do update set data=excluded.data;
 end loop;
 insert into changes(company,revision,request,actor,action,records) values(cid,n+1,rid,uid,op,array(select value->>'id' from jsonb_array_elements(batch)));
 update companies set revision=n+1,name=title where id=cid;
 return n+1;
end $$;
alter table companies enable row level security;
alter table memberships enable row level security;
alter table entries enable row level security;
alter table changes enable row level security;
revoke all on function erp_commit(uuid,bigint,uuid,uuid,text,text,jsonb), erp_snapshot(uuid) from public;
