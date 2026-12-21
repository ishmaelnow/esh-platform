-- Daily execution is separate from recurring assignments and ordinary ride bookings.
alter table public.school_routes add constraint school_routes_tenant_route_unique unique(tenant_id,route_id);
create table public.school_daily_journeys (
  journey_id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants,
  route_id uuid not null,
  route_revision integer not null check(route_revision>0),
  driver_profile_id uuid not null,
  vehicle_id uuid not null,
  driver_label text not null,
  vehicle_label text not null,
  service_date date not null,
  time_zone text not null,
  details jsonb not null,
  stop_states jsonb not null check(jsonb_typeof(stop_states)='array'),
  state text not null check(state in ('in_progress','completed')),
  revision integer not null check(revision>0),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique(route_id,service_date),
  foreign key(tenant_id,route_id) references public.school_routes(tenant_id,route_id),
  foreign key(route_id,route_revision) references public.school_route_revisions(route_id,revision),
  foreign key(tenant_id,driver_profile_id) references public.driver_profiles(tenant_id,driver_profile_id),
  foreign key(tenant_id,vehicle_id) references public.vehicles(tenant_id,vehicle_id),
  check((state='in_progress' and finished_at is null) or (state='completed' and finished_at is not null))
);
create unique index school_daily_one_active_driver on public.school_daily_journeys(driver_profile_id) where state='in_progress';
create unique index school_daily_one_active_vehicle on public.school_daily_journeys(vehicle_id) where state='in_progress';
create index school_daily_tenant_date on public.school_daily_journeys(tenant_id,service_date);
create table public.school_daily_events (
  journey_id uuid not null references public.school_daily_journeys,
  revision integer not null check(revision>0),
  actor_id uuid not null references public.person_profiles,
  request_key uuid not null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  primary key(journey_id,revision),
  unique(actor_id,request_key)
);
alter table public.school_daily_journeys enable row level security;
alter table public.school_daily_events enable row level security;
revoke all on public.school_daily_journeys,public.school_daily_events from public,anon,authenticated,service_role;
create trigger school_daily_events_immutable before update or delete on public.school_daily_events
  for each row execute function public.school_route_immutable();
create trigger school_daily_events_no_truncate before truncate on public.school_daily_events
  for each statement execute function public.school_route_immutable();

create function public.school_daily_snapshot_immutable() returns trigger
language plpgsql set search_path=public as $$
begin
  if (to_jsonb(new)-array['state','revision','stop_states','finished_at']) is distinct from
     (to_jsonb(old)-array['state','revision','stop_states','finished_at']) then
    raise exception 'Daily journey snapshot is immutable';
  end if;
  return new;
end; $$;
create trigger school_daily_snapshot_immutable before update on public.school_daily_journeys
  for each row execute function public.school_daily_snapshot_immutable();

create function public.school_daily_audit(j public.school_daily_journeys,action_value text,stop_value integer)
returns void language sql security definer set search_path=public as $$
  insert into public.tenant_audit_events(tenant_id,event_name,actor_type,actor_person_id,actor_platform_roles,
    reason,correlation_id,resource_type,resource_id,metadata)
  values(j.tenant_id,'school_journey.'||action_value,'person',public.current_person_id(),'{}',
    'Explicit daily school journey action',gen_random_uuid(),'school_daily_journey',j.journey_id::text,
    jsonb_strip_nulls(jsonb_build_object('routeId',j.route_id,'revision',j.revision,'stopIndex',stop_value)));
$$;

create function public.start_my_school_journey(route_value uuid,expected_revision integer,request_value uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare d uuid:=public.school_route_driver(); actor uuid:=public.current_person_id();
  r public.school_routes; j public.school_daily_journeys; e public.school_daily_events;
  payload_value jsonb:=jsonb_build_object('action','start','routeId',route_value,'routeRevision',expected_revision);
  today date;
begin
  if route_value is null or request_value is null or expected_revision is null then raise exception 'Choose an assigned route'; end if;
  perform pg_advisory_xact_lock(hashtextextended('school-driver-day:'||d::text,0));
  select * into e from public.school_daily_events where actor_id=actor and request_key=request_value;
  if found then
    if e.payload<>payload_value then raise exception 'Retry details changed'; end if;
    if not exists(select 1 from public.school_daily_journeys where journey_id=e.journey_id and driver_profile_id=d) then
      raise exception 'Daily journey unavailable'; end if;
    return e.journey_id;
  end if;
  select * into r from public.school_routes where route_id=route_value;
  if r.route_id is null then raise exception 'Assigned route unavailable'; end if;
  perform pg_advisory_xact_lock(hashtextextended('school-routes:'||r.tenant_id::text,0));
  select * into r from public.school_routes where route_id=route_value for update;
  if r.state<>'assigned' or r.driver_profile_id<>d then raise exception 'Assigned route unavailable'; end if;
  if r.revision<>expected_revision then raise exception 'Route changed. Refresh school routes'; end if;
  today:=(now() at time zone (r.details->>'timeZone'))::date;
  if today not between (r.details->>'startDate')::date and (r.details->>'endDate')::date
    or not((r.details->'weekdays') @> jsonb_build_array(extract(isodow from today)::integer)) then
    raise exception 'This route does not serve today in its local time zone';
  end if;
  select * into j from public.school_daily_journeys where route_id=r.route_id and service_date=today;
  if found then
    if j.driver_profile_id<>d then raise exception 'Today already has a journey with another Driver'; end if;
    return j.journey_id;
  end if;
  if exists(select 1 from public.school_daily_journeys where driver_profile_id=d and state='in_progress') then
    raise exception 'Finish your active school journey first'; end if;
  if exists(select 1 from public.school_daily_journeys where vehicle_id=r.vehicle_id and state='in_progress') then
    raise exception 'Assigned vehicle has an active school journey. Contact your company'; end if;
  if not exists(select 1 from public.vehicles where vehicle_id=r.vehicle_id and tenant_id=r.tenant_id and status='active') then
    raise exception 'Assigned vehicle is unavailable. Contact your company'; end if;
  insert into public.school_daily_journeys(tenant_id,route_id,route_revision,driver_profile_id,vehicle_id,
    driver_label,vehicle_label,service_date,time_zone,details,stop_states,state,revision)
  select r.tenant_id,r.route_id,r.revision,d,r.vehicle_id,p.display_name,v.vehicle_number||' · '||v.license_plate,
    today,r.details->>'timeZone',r.details,
    (select jsonb_agg('"pending"'::jsonb order by ordinality) from jsonb_array_elements(r.details->'stops') with ordinality),
    'in_progress',1 from public.driver_profiles p join public.vehicles v on v.vehicle_id=r.vehicle_id where p.driver_profile_id=d
  returning * into j;
  insert into public.school_daily_events values(j.journey_id,1,actor,request_value,payload_value,now());
  perform public.school_daily_audit(j,'started',null);
  return j.journey_id;
end; $$;

create function public.update_my_school_journey(journey_value uuid,expected_revision integer,
  action_value text,stop_value integer,request_value uuid) returns uuid
language plpgsql security definer set search_path=public as $$
declare d uuid:=public.school_route_driver(); actor uuid:=public.current_person_id();
  j public.school_daily_journeys; e public.school_daily_events; s jsonb; peer integer; states jsonb;
  payload_value jsonb:=jsonb_build_object('action',action_value,'journeyId',journey_value,'revision',expected_revision,'stopIndex',stop_value);
begin
  if journey_value is null or request_value is null or expected_revision is null
    or action_value is null or action_value not in ('pickup','dropoff','absent','finish') then raise exception 'Choose a daily journey action'; end if;
  perform pg_advisory_xact_lock(hashtextextended('school-driver-day:'||d::text,0));
  select * into j from public.school_daily_journeys where journey_id=journey_value for update;
  if j.journey_id is null or j.driver_profile_id<>d then raise exception 'Daily journey unavailable'; end if;
  select * into e from public.school_daily_events where actor_id=actor and request_key=request_value;
  if found then
    if e.payload<>payload_value then raise exception 'Retry details changed'; end if;
    return j.journey_id;
  end if;
  if j.revision<>expected_revision then raise exception 'Journey changed. Refresh before retrying'; end if;
  if j.state<>'in_progress' then raise exception 'Journey is already finished'; end if;
  states:=j.stop_states;
  if action_value='finish' then
    if stop_value is not null then raise exception 'Finish does not select a stop'; end if;
    if exists(select 1 from jsonb_array_elements_text(states) state_value where state_value='pending') then
      raise exception 'Resolve every student before finishing'; end if;
  else
    if stop_value is null or stop_value<0 or stop_value>=jsonb_array_length(j.details->'stops') then raise exception 'Choose a journey stop'; end if;
    s:=(j.details->'stops')->stop_value;
    if states->>stop_value<>'pending' then raise exception 'This stop is already recorded'; end if;
    if action_value in ('pickup','absent') then
      if s->>'kind'<>'pickup' then raise exception 'Choose a pickup stop'; end if;
      states:=jsonb_set(states,array[stop_value::text],to_jsonb(case when action_value='pickup' then 'picked_up'::text else 'absent'::text end));
      if action_value='absent' then
        select ordinality::integer-1 into peer from jsonb_array_elements(j.details->'stops') with ordinality x(value,ordinality)
          where value->>'studentId'=s->>'studentId' and value->>'kind'='dropoff';
        states:=jsonb_set(states,array[peer::text],'"absent"');
      end if;
    else
      if s->>'kind'<>'dropoff' then raise exception 'Choose a drop-off stop'; end if;
      select ordinality::integer-1 into peer from jsonb_array_elements(j.details->'stops') with ordinality x(value,ordinality)
        where value->>'studentId'=s->>'studentId' and value->>'kind'='pickup';
      if states->>peer<>'picked_up' then raise exception 'Record this student pickup before drop-off'; end if;
      states:=jsonb_set(states,array[stop_value::text],'"dropped_off"');
    end if;
  end if;
  update public.school_daily_journeys set stop_states=states,revision=revision+1,
    state=case when action_value='finish' then 'completed' else state end,
    finished_at=case when action_value='finish' then now() else null end
    where journey_id=j.journey_id returning * into j;
  insert into public.school_daily_events values(j.journey_id,j.revision,actor,request_value,payload_value,now());
  perform public.school_daily_audit(j,action_value,stop_value);
  return j.journey_id;
end; $$;

create function public.my_school_journeys() returns jsonb
language plpgsql stable security definer set search_path=public as $$
declare d uuid:=public.school_route_driver();
begin
  return jsonb_build_object(
    'journeys',coalesce((select jsonb_agg(to_jsonb(j) order by started_at desc) from public.school_daily_journeys j
      where driver_profile_id=d and (state='in_progress' or service_date=(now() at time zone time_zone)::date)),'[]'),
    'startable',coalesce((select jsonb_agg(jsonb_build_object('route_id',r.route_id,'route_revision',r.revision,
      'service_date',(now() at time zone (r.details->>'timeZone'))::date)) from public.school_routes r
      where r.driver_profile_id=d and r.state='assigned'
      and (now() at time zone (r.details->>'timeZone'))::date between (r.details->>'startDate')::date and (r.details->>'endDate')::date
      and (r.details->'weekdays') @> jsonb_build_array(extract(isodow from (now() at time zone (r.details->>'timeZone')))::integer)
      and not exists(select 1 from public.school_daily_journeys j where j.route_id=r.route_id and j.service_date=(now() at time zone (r.details->>'timeZone'))::date)),'[]'));
end; $$;

create function public.school_journeys_workspace(t uuid,service_date_value date default null) returns jsonb
language plpgsql stable security definer set search_path=public as $$
begin
  if not public.school_route_reviewer(t) then raise exception 'School route staff access required'; end if;
  return coalesce((select jsonb_agg(to_jsonb(j) order by service_date desc,started_at desc) from public.school_daily_journeys j
    where tenant_id=t and (case when service_date_value is not null then service_date=service_date_value
      else state='in_progress' or service_date=(now() at time zone time_zone)::date end)),'[]');
end; $$;

revoke all on function public.school_daily_snapshot_immutable(),public.school_daily_audit(public.school_daily_journeys,text,integer),
  public.start_my_school_journey(uuid,integer,uuid),public.update_my_school_journey(uuid,integer,text,integer,uuid),
  public.my_school_journeys(),public.school_journeys_workspace(uuid,date) from public,anon,authenticated,service_role;
grant execute on function public.start_my_school_journey(uuid,integer,uuid),public.update_my_school_journey(uuid,integer,text,integer,uuid),
  public.my_school_journeys(),public.school_journeys_workspace(uuid,date) to authenticated;
