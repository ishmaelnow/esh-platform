-- Company-managed assignments. No operational activation, offers or ride-hailing writes.
create table public.school_route_driver_preferences (
  driver_profile_id uuid primary key references public.driver_profiles on delete restrict,
  willing boolean not null default false,
  updated_at timestamptz not null default now()
);
create table public.school_routes (
  route_id uuid primary key,
  tenant_id uuid not null references public.tenants on delete restrict,
  revision integer not null check(revision > 0),
  state text not null check(state in ('draft','assigned','archived')),
  driver_profile_id uuid,
  vehicle_id uuid,
  details jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid not null references public.person_profiles,
  foreign key(tenant_id,driver_profile_id) references public.driver_profiles(tenant_id,driver_profile_id),
  foreign key(tenant_id,vehicle_id) references public.vehicles(tenant_id,vehicle_id),
  check(state <> 'assigned' or (driver_profile_id is not null and vehicle_id is not null))
);
create index school_routes_tenant on public.school_routes(tenant_id,updated_at desc);
create index school_routes_driver on public.school_routes(driver_profile_id) where state='assigned';
create table public.school_route_revisions (
  route_id uuid not null references public.school_routes on delete restrict,
  revision integer not null,
  tenant_id uuid not null references public.tenants,
  actor_id uuid not null references public.person_profiles,
  request_key uuid not null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  primary key(route_id,revision),
  unique(tenant_id,actor_id,request_key)
);
alter table public.school_route_driver_preferences enable row level security;
alter table public.school_routes enable row level security;
alter table public.school_route_revisions enable row level security;
revoke all on public.school_route_driver_preferences,public.school_routes,public.school_route_revisions
  from public,anon,authenticated,service_role;

create function public.school_route_reviewer(t uuid) returns boolean
language sql stable security definer set search_path=public as $$
  select coalesce(public.has_student_enrollment_access(t,'reviewer'),false);
$$;
create function public.school_route_driver() returns uuid
language plpgsql stable security definer set search_path=public as $$
declare d uuid:=public.require_preorder_driver();
begin
  if not exists(select 1 from public.driver_profiles p join auth.users u on u.id=auth.uid()
    where p.driver_profile_id=d and u.email_confirmed_at is not null) then
    raise exception 'Verified active Driver access required';
  end if;
  return d;
end; $$;

create function public.school_route_immutable() returns trigger
language plpgsql set search_path=public as $$
begin raise exception 'School route history is immutable'; end; $$;
create trigger school_route_history_immutable before update or delete on public.school_route_revisions
  for each row execute function public.school_route_immutable();
create trigger school_route_history_no_truncate before truncate on public.school_route_revisions
  for each statement execute function public.school_route_immutable();

create function public.school_route_audit(t uuid,event_value text,resource_value uuid,metadata_value jsonb)
returns void language sql security definer set search_path=public as $$
  insert into public.tenant_audit_events(tenant_id,event_name,actor_type,actor_person_id,actor_platform_roles,
    reason,correlation_id,resource_type,resource_id,metadata)
  values(t,event_value,'person',public.current_person_id(),'{}','Explicit school route action',gen_random_uuid(),
    case when event_value='school_route.saved' then 'school_route' else 'driver_profile' end,
    resource_value::text,metadata_value);
$$;

-- No policy language, qualification identifiers, fixed student count or shared-school assumption.
create function public.validate_school_route(d jsonb) returns void
language plpgsql set search_path=public as $$
declare student jsonb; stop jsonb; ids text[]:='{}'; pickups text[]:='{}'; drops text[]:='{}'; id text;
begin
  if jsonb_typeof(d) is distinct from 'object' or octet_length(d::text)>524288
    or coalesce(length(btrim(d->>'name')),0) not between 1 and 160
    or coalesce(d->>'direction','') not in ('morning','return')
    or not exists(select 1 from pg_timezone_names where name=d->>'timeZone')
    or coalesce(d->>'startDate','') !~ '^\d{4}-\d{2}-\d{2}$'
    or coalesce(d->>'endDate','') !~ '^\d{4}-\d{2}-\d{2}$'
    or (d->>'endDate')::date < (d->>'startDate')::date
    or coalesce(d->>'startTime','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    or coalesce(d->>'endTime','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    or (d->>'endTime')::time <= (d->>'startTime')::time
    or jsonb_typeof(d->'weekdays') is distinct from 'array'
    or jsonb_array_length(d->'weekdays') not between 1 and 7
    or jsonb_typeof(d->'students') is distinct from 'array'
    or jsonb_array_length(d->'students')=0
    or jsonb_typeof(d->'stops') is distinct from 'array'
    or length(coalesce(d->>'notes',''))>2000 then
    raise exception 'Enter route name, dates, time zone, service times, days and students';
  end if;
  if exists(select 1 from jsonb_array_elements(d->'weekdays') w where w::text !~ '^[1-7]$') then
    raise exception 'Choose valid service weekdays';
  end if;
  for student in select * from jsonb_array_elements(d->'students') loop
    id:=student->>'id';
    if coalesce(id,'') !~ '^[0-9a-fA-F-]{36}$' or id=any(ids)
      or coalesce(length(btrim(student->>'name')),0) not between 1 and 120
      or coalesce(length(btrim(student->>'home')),0) not between 5 and 400
      or coalesce(length(btrim(student->>'school')),0) not between 5 and 400
      or length(coalesce(student->>'requirements',''))>1000 then
      raise exception 'Each student needs their own name, home and school address';
    end if;
    perform id::uuid;
    ids:=array_append(ids,id);
  end loop;
  for stop in select * from jsonb_array_elements(d->'stops') loop
    id:=stop->>'studentId';
    if id is null or not(id=any(ids)) or coalesce(stop->>'kind','') not in ('pickup','dropoff') then
      raise exception 'Choose a valid student for every stop';
    end if;
    if stop->>'kind'='pickup' then
      if id=any(pickups) then raise exception 'Duplicate pickup'; end if;
      pickups:=array_append(pickups,id);
    else
      if not(id=any(pickups)) or id=any(drops) then raise exception 'Pickup must precede drop-off'; end if;
      drops:=array_append(drops,id);
    end if;
  end loop;
  if cardinality(ids)<>cardinality(pickups) or cardinality(ids)<>cardinality(drops) then
    raise exception 'Every student needs one pickup and one drop-off';
  end if;
end; $$;

create function public.save_school_route(t uuid,r uuid,expected_revision integer,data_value jsonb,
  state_value text,driver_value uuid,vehicle_value uuid,request_value uuid) returns integer
language plpgsql security definer set search_path=public as $$
declare prior public.school_routes; replay public.school_route_revisions; payload_value jsonb; rev integer;
begin
  if not public.school_route_reviewer(t) then raise exception 'School route staff access required'; end if;
  if r is null or request_value is null or expected_revision is null or expected_revision<0
    or state_value is null or state_value not in ('draft','assigned','archived') then
    raise exception 'Choose a route and assignment state'; end if;
  perform pg_advisory_xact_lock(hashtextextended('school-routes:'||t::text,0));
  payload_value:=jsonb_build_object('routeId',r,'state',state_value,'details',data_value,
    'driverId',driver_value,'vehicleId',vehicle_value);
  select * into replay from public.school_route_revisions
    where tenant_id=t and actor_id=public.current_person_id() and request_key=request_value;
  if found then
    if replay.route_id<>r or replay.payload<>payload_value then raise exception 'Retry details changed'; end if;
    return replay.revision;
  end if;
  perform public.validate_school_route(data_value);
  select * into prior from public.school_routes where route_id=r for update;
  if found and (prior.tenant_id<>t or prior.revision<>expected_revision) then
    raise exception 'Route changed. Refresh before editing';
  elsif not found and expected_revision<>0 then raise exception 'Route unavailable'; end if;
  -- A route cannot silently lose its assignment through an ordinary save.
  if state_value='assigned' then
    if driver_value is null or vehicle_value is null then raise exception 'Select both Driver and vehicle'; end if;
    if not exists(select 1 from public.driver_profiles d join public.person_profiles p on p.person_id=d.person_id
      join auth.users u on u.id=p.auth_user_id where d.tenant_id=t and d.driver_profile_id=driver_value
      and d.status='active' and p.status='active' and u.email_confirmed_at is not null) then
      raise exception 'Select an active Driver in this company'; end if;
    if prior.driver_profile_id is distinct from driver_value or prior.state is distinct from 'assigned' then
      if not exists(select 1 from public.school_route_driver_preferences
        where driver_profile_id=driver_value and willing) then raise exception 'Driver must opt in to school assignments'; end if;
    end if;
    if not exists(select 1 from public.vehicles where tenant_id=t and vehicle_id=vehicle_value and status='active') then
      raise exception 'Select an active vehicle in this company'; end if;
  elsif driver_value is not null or vehicle_value is not null then
    raise exception 'Only assigned routes carry a Driver and vehicle';
  end if;
  rev:=coalesce(prior.revision,0)+1;
  insert into public.school_routes(route_id,tenant_id,revision,state,driver_profile_id,vehicle_id,details,updated_by)
    values(r,t,rev,state_value,driver_value,vehicle_value,data_value,public.current_person_id())
    on conflict(route_id) do update set revision=excluded.revision,state=excluded.state,
      driver_profile_id=excluded.driver_profile_id,vehicle_id=excluded.vehicle_id,details=excluded.details,
      updated_by=excluded.updated_by,updated_at=now();
  insert into public.school_route_revisions values(r,rev,t,public.current_person_id(),request_value,payload_value,now());
  perform public.school_route_audit(t,'school_route.saved',r,
    jsonb_build_object('revision',rev,'state',state_value,'studentCount',jsonb_array_length(data_value->'students'),
      'driverId',driver_value,'vehicleId',vehicle_value));
  return rev;
end; $$;

create function public.school_route_workspace(t uuid) returns jsonb
language plpgsql stable security definer set search_path=public as $$
begin
  if not public.school_route_reviewer(t) then raise exception 'School route staff access required'; end if;
  return jsonb_build_object(
    'routes',coalesce((select jsonb_agg(to_jsonb(r) order by updated_at desc) from public.school_routes r where tenant_id=t),'[]'),
    'drivers',coalesce((select jsonb_agg(jsonb_build_object('id',d.driver_profile_id,'name',d.display_name,
      'willing',coalesce(p.willing,false)) order by d.display_name)
      from public.driver_profiles d left join public.school_route_driver_preferences p using(driver_profile_id)
      where d.tenant_id=t and d.status='active' and d.person_id is not null),'[]'),
    'vehicles',coalesce((select jsonb_agg(jsonb_build_object('id',vehicle_id,'name',vehicle_number||' · '||license_plate)
      order by vehicle_number) from public.vehicles where tenant_id=t and status='active'),'[]'));
end; $$;

create function public.my_driver_school_routes() returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare d uuid:=public.school_route_driver();
begin
  return jsonb_build_object('willing',coalesce((select willing from public.school_route_driver_preferences where driver_profile_id=d),false),
    'routes',coalesce((select jsonb_agg((to_jsonb(r)-'updated_by')||jsonb_build_object('vehicle_label',v.vehicle_number||' · '||v.license_plate) order by r.updated_at desc)
      from public.school_routes r join public.vehicles v on v.vehicle_id=r.vehicle_id and v.tenant_id=r.tenant_id
      where r.driver_profile_id=d and r.state='assigned'),'[]'));
end; $$;
create function public.set_my_school_route_willingness(enabled_value boolean) returns boolean
language plpgsql security definer set search_path=public as $$
declare d uuid:=public.school_route_driver(); t uuid;
begin
  if enabled_value is null then raise exception 'Choose school assignment preference'; end if;
  select tenant_id into t from public.driver_profiles where driver_profile_id=d;
  perform pg_advisory_xact_lock(hashtextextended('school-routes:'||t::text,0));
  insert into public.school_route_driver_preferences values(d,enabled_value,now())
    on conflict(driver_profile_id) do update set willing=excluded.willing,updated_at=now();
  perform public.school_route_audit(t,'school_route.driver_preference',d,jsonb_build_object('willing',enabled_value));
  return enabled_value;
end; $$;

-- No direct table reads: only exact reviewer/company or current assigned Driver projections.
revoke all on function public.school_route_reviewer(uuid),public.school_route_driver(),public.school_route_immutable(),
  public.school_route_audit(uuid,text,uuid,jsonb),
  public.validate_school_route(jsonb),public.save_school_route(uuid,uuid,integer,jsonb,text,uuid,uuid,uuid),
  public.school_route_workspace(uuid),public.my_driver_school_routes(),public.set_my_school_route_willingness(boolean)
  from public,anon,authenticated,service_role;
grant execute on function public.save_school_route(uuid,uuid,integer,jsonb,text,uuid,uuid,uuid),
  public.school_route_workspace(uuid),public.my_driver_school_routes(),public.set_my_school_route_willingness(boolean)
  to authenticated;
