-- Staff corrections append an immutable event and preserve the original Driver history.
create index school_daily_corrections_journey
  on public.school_daily_events(journey_id,revision)
  where payload->>'action'='staff_correct';

create function public.school_daily_correction_audit(
  j public.school_daily_journeys,pickup_value integer,state_value text,reason_value text
) returns void language sql security definer set search_path=public as $$
  insert into public.tenant_audit_events(tenant_id,event_name,actor_type,actor_person_id,actor_platform_roles,
    reason,correlation_id,resource_type,resource_id,metadata)
  values(j.tenant_id,'school_journey.staff_corrected','person',public.current_person_id(),'{}',
    'School staff corrected a daily journey status ('||reason_value||').',gen_random_uuid(),
    'school_daily_journey',j.journey_id::text,
    jsonb_build_object('routeId',j.route_id,'revision',j.revision,'pickupStopIndex',pickup_value,
      'state',state_value,'reasonCode',reason_value));
$$;

create function public.correct_school_journey_staff(
  journey_value uuid,expected_revision integer,stop_value integer,state_value text,
  reason_value text,request_value uuid
) returns uuid language plpgsql security definer set search_path=public as $$
declare
  actor uuid:=public.current_person_id();
  j public.school_daily_journeys;
  e public.school_daily_events;
  payload_value jsonb;
  states jsonb;
  student_value text;
  dropoff_value integer;
  prior_state text;
begin
  if journey_value is null or expected_revision is null or expected_revision<1
    or stop_value is null or stop_value<0 or request_value is null
    or state_value is null or state_value not in ('pending','picked_up','dropped_off','absent')
    or reason_value is null or reason_value not in
      ('driver_reported_error','school_staff_verified_error','late_status_entry') then
    raise exception 'Choose a valid correction status and reason';
  end if;

  select * into j from public.school_daily_journeys where journey_id=journey_value for update;
  if not found or not public.school_route_reviewer(j.tenant_id) then
    raise exception 'School route staff access required';
  end if;
  payload_value:=jsonb_build_object('action','staff_correct','journeyId',journey_value,
    'revision',expected_revision,'pickupStopIndex',stop_value,'state',state_value,'reasonCode',reason_value);
  select * into e from public.school_daily_events where actor_id=actor and request_key=request_value;
  if found then
    if e.payload<>payload_value or e.journey_id<>journey_value then
      raise exception 'Retry details changed';
    end if;
    return e.journey_id;
  end if;
  if j.revision<>expected_revision then raise exception 'Journey changed. Refresh before retrying'; end if;
  if stop_value>=jsonb_array_length(j.details->'stops')
    or (j.details->'stops')->stop_value->>'kind'<>'pickup' then
    raise exception 'Choose a student pickup to correct';
  end if;
  student_value:=(j.details->'stops')->stop_value->>'studentId';
  select ordinality::integer-1 into dropoff_value
    from jsonb_array_elements(j.details->'stops') with ordinality x(value,ordinality)
    where value->>'studentId'=student_value and value->>'kind'='dropoff';
  if dropoff_value is null then raise exception 'Student route stops are unavailable'; end if;

  states:=j.stop_states;
  if states->>stop_value='absent' and states->>dropoff_value='absent' then prior_state:='absent';
  elsif states->>stop_value='pending' and states->>dropoff_value='pending' then prior_state:='pending';
  elsif states->>stop_value='picked_up' and states->>dropoff_value='pending' then prior_state:='picked_up';
  elsif states->>stop_value='picked_up' and states->>dropoff_value='dropped_off' then prior_state:='dropped_off';
  else raise exception 'Student journey status is inconsistent'; end if;
  if prior_state=state_value then raise exception 'Student already has this journey status'; end if;
  if j.state='completed' and state_value in ('pending','picked_up') then
    raise exception 'A finished journey can only be corrected to a resolved status';
  end if;

  states:=jsonb_set(states,array[stop_value::text],to_jsonb(
    case state_value when 'dropped_off' then 'picked_up' when 'absent' then 'absent'
      when 'pending' then 'pending' else 'picked_up' end));
  states:=jsonb_set(states,array[dropoff_value::text],to_jsonb(
    case state_value when 'dropped_off' then 'dropped_off' when 'absent' then 'absent'
      else 'pending' end));
  update public.school_daily_journeys set stop_states=states,revision=revision+1
    where journey_id=j.journey_id returning * into j;
  insert into public.school_daily_events(journey_id,revision,actor_id,request_key,payload,created_at)
    values(j.journey_id,j.revision,actor,request_value,payload_value,now());
  perform public.school_daily_correction_audit(j,stop_value,state_value,reason_value);
  return j.journey_id;
end; $$;

create or replace function public.school_journeys_workspace(t uuid,service_date_value date default null)
returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.school_route_reviewer(t) then raise exception 'School route staff access required'; end if;
  return coalesce((
    select jsonb_agg(to_jsonb(j)||jsonb_build_object('corrections',coalesce((
      select jsonb_agg(jsonb_build_object('revision',e.revision,
        'pickupStopIndex',(e.payload->>'pickupStopIndex')::integer,'state',e.payload->>'state',
        'reasonCode',e.payload->>'reasonCode','createdAt',e.created_at) order by e.revision)
      from public.school_daily_events e where e.journey_id=j.journey_id
        and e.payload->>'action'='staff_correct'
    ),'[]'::jsonb)) order by j.service_date desc,j.started_at desc)
    from public.school_daily_journeys j where j.tenant_id=t
      and (case when service_date_value is not null then j.service_date=service_date_value
        else j.state='in_progress' or j.service_date=(now() at time zone j.time_zone)::date end)
  ),'[]'::jsonb);
end; $$;

revoke all on function public.school_daily_correction_audit(public.school_daily_journeys,integer,text,text),
  public.correct_school_journey_staff(uuid,integer,integer,text,text,uuid),
  public.school_journeys_workspace(uuid,date) from public,anon,authenticated,service_role;
grant execute on function public.correct_school_journey_staff(uuid,integer,integer,text,text,uuid),
  public.school_journeys_workspace(uuid,date) to authenticated;
