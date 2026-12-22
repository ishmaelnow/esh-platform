// Actual migration in a disposable embedded PostgreSQL database. No cloud/provider access.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { PGlite } = require("@electric-sql/pglite");
const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
async function main() {
  const db = new PGlite();
  const rows = async (sql, params) => (await db.query(sql, params)).rows;
  const actor = async (n) => {
    await db.exec("reset role");
    await rows("select set_config('request.jwt.claim.sub',$1,false)", [id(n)]);
    await db.exec("set role authenticated");
  };
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create schema auth; grant usage on schema auth,public to authenticated;
      create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create table tenants(tenant_id uuid primary key,status text);
      create table person_profiles(person_id uuid primary key,auth_user_id uuid,status text);
      create table reviewers(tenant_id uuid,person_id uuid);
      create table driver_profiles(driver_profile_id uuid primary key,tenant_id uuid,person_id uuid,status text,display_name text, unique(tenant_id,driver_profile_id));
      create table vehicles(vehicle_id uuid primary key,tenant_id uuid,status text,vehicle_number text,license_plate text,unique(tenant_id,vehicle_id));
      create table tenant_audit_events(tenant_id uuid,event_name text,actor_type text,actor_person_id uuid,actor_platform_roles text[],reason text,correlation_id uuid,resource_type text,resource_id text,metadata jsonb);
      create function current_person_id() returns uuid language sql stable security definer as $$select person_id from person_profiles where auth_user_id=auth.uid() and status='active'$$;
      create function has_student_enrollment_access(t uuid,purpose text) returns boolean language sql stable security definer as $$select purpose='reviewer' and exists(select 1 from reviewers r join tenants t1 on t1.tenant_id=r.tenant_id join person_profiles p on p.person_id=r.person_id join auth.users u on u.id=p.auth_user_id where r.tenant_id=t and u.id=auth.uid() and u.email_confirmed_at is not null and p.status='active' and t1.status='active')$$;
      create function current_driver_profile_id() returns uuid language sql stable security definer as $$select driver_profile_id from driver_profiles d join person_profiles p on p.person_id=d.person_id where p.auth_user_id=auth.uid() order by driver_profile_id limit 1$$;
      insert into tenants values('${id(1)}','active'),('${id(2)}','active');
      insert into auth.users select ('00000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid,now() from generate_series(10,15)n;
      insert into person_profiles select id,id,'active' from auth.users;
      insert into reviewers values('${id(1)}','${id(10)}'),('${id(2)}','${id(11)}');
      insert into driver_profiles values('${id(30)}','${id(1)}','${id(12)}','active','TEST DRIVER A'),('${id(31)}','${id(1)}','${id(13)}','active','TEST DRIVER B'),('${id(32)}','${id(2)}','${id(14)}','active','OTHER COMPANY DRIVER');
      insert into vehicles values('${id(40)}','${id(1)}','active','TEST VAN','TEST-1'),('${id(41)}','${id(2)}','active','OTHER VAN','TEST-2');`);
    const prior = fs.readFileSync(
      path.join(__dirname, "../../supabase/migrations/20261009000100_driver_preorders.sql"),
      "utf8",
    );
    await db.exec(
      prior.match(/create function public\.require_preorder_driver\(\)[\s\S]*?end; \$\$;/)[0],
    );
    await db.exec(
      fs.readFileSync(
        path.join(
          __dirname,
          "../../supabase/migrations/20261127000100_school_route_assignments.sql",
        ),
        "utf8",
      ),
    );
    await db.exec(
      fs.readFileSync(
        path.join(__dirname, "../../supabase/migrations/20261213000100_school_daily_journeys.sql"),
        "utf8",
      ),
    );
    await db.exec(
      fs.readFileSync(
        path.join(
          __dirname,
          "../../supabase/migrations/20261222000100_school_daily_journey_staff_corrections.sql",
        ),
        "utf8",
      ),
    );
    const details = (count = 2) => {
      const students = Array.from({ length: count }, (_, i) => ({
        id: id(100 + i),
        name: `TEST STUDENT ${i}`,
        home: `${100 + i} TEST HOME ROAD`,
        school: `${200 + i} TEST SCHOOL ROAD`,
        requirements: i ? "" : "Customer supplied booster requirement",
      }));
      return {
        name: "TEST SHARED ROUTE",
        direction: "morning",
        timeZone: "America/New_York",
        startDate: "2026-12-01",
        endDate: "2027-06-01",
        startTime: "07:00",
        endTime: "09:00",
        weekdays: [1, 2, 3, 4, 5],
        students,
        stops: ["pickup", "dropoff"].flatMap((kind) =>
          students.map((s) => ({ studentId: s.id, kind })),
        ),
        notes: "TEST ONLY",
      };
    };
    const routeId = randomUUID(),
      key = randomUUID();
    const save = async (d, options = {}) =>
      (
        await rows("select save_school_route($1,$2,$3,$4,$5,$6,$7,$8) as revision", [
          options.tenant ?? id(1),
          options.route ?? routeId,
          options.rev ?? 0,
          d,
          options.state ?? "draft",
          options.driver ?? null,
          options.vehicle ?? null,
          options.key ?? randomUUID(),
        ])
      )[0].revision;
    await actor(10);
    assert.equal(await save(details(), { key }), 1);
    assert.equal(await save(details(), { key }), 1, "unchanged retry returns same revision");
    await assert.rejects(save({ ...details(), name: "changed" }, { key }), /Retry details changed/);
    await assert.rejects(save(details()), /Route changed/);
    const invalidOrder = details();
    invalidOrder.stops.reverse();
    await assert.rejects(save(invalidOrder, { route: randomUUID() }), /Pickup must precede/);
    await assert.rejects(
      save({ ...details(), timeZone: "TEST/INVALID" }, { route: randomUUID() }),
      /Enter route/,
    );
    await assert.rejects(
      save({ ...details(), students: [] }, { route: randomUUID() }),
      /Enter route/,
    );
    await assert.rejects(
      save(details(), { rev: 1, state: "assigned", driver: id(30), vehicle: id(40) }),
      /Driver must opt in/,
    );
    await actor(12);
    await rows("select set_my_school_route_willingness(true)");
    await assert.rejects(
      rows("select school_route_workspace($1)", [id(1)]),
      /staff access required/,
    );
    await actor(10);
    assert.equal(
      await save(details(), { rev: 1, state: "assigned", driver: id(30), vehicle: id(40) }),
      2,
    );
    await assert.rejects(
      save(details(), { rev: 2, state: "assigned", driver: id(30), vehicle: id(41) }),
      /active vehicle/,
    );
    await assert.rejects(
      save(details(), { rev: 2, state: "assigned", driver: id(32), vehicle: id(40) }),
      /active Driver/,
    );
    await actor(12);
    const own = (await rows("select my_driver_school_routes() as result"))[0].result;
    assert.equal(own.routes.length, 1);
    assert.equal(own.routes[0].vehicle_label, "TEST VAN · TEST-1");
    assert.equal(own.routes[0].details.students.length, 2);
    assert.equal(own.routes[0].updated_by, undefined);
    await rows("select set_my_school_route_willingness(false)");
    assert.equal(
      (await rows("select my_driver_school_routes() as result"))[0].result.routes.length,
      1,
      "opting out never unassigns existing work",
    );
    await actor(13);
    assert.equal(
      (await rows("select my_driver_school_routes() as result"))[0].result.routes.length,
      0,
    );
    await assert.rejects(save(details(), { rev: 2 }), /staff access required/);
    await actor(11);
    await assert.rejects(
      rows("select school_route_workspace($1)", [id(1)]),
      /staff access required/,
    );
    await assert.rejects(save(details(), { tenant: id(2), rev: 2 }), /Route changed/);
    await actor(10);
    // Continuing the exact existing assignment does not require opting in again.
    assert.equal(
      await save(
        { ...details(), notes: "TEST UPDATED" },
        { rev: 2, state: "assigned", driver: id(30), vehicle: id(40) },
      ),
      3,
    );
    for (const count of [1, 4, 25])
      assert.equal(await save(details(count), { route: randomUUID() }), 1);
    // Daily execution: actual new migration, no live DB or external services.
    const dayRoute = randomUUID(),
      returnDayRoute = randomUUID(),
      expiredDayRoute = randomUUID(),
      otherDriverRoute = randomUUID();
    const today = (
      await rows("select (now() at time zone 'America/New_York')::date::text as day")
    )[0].day;
    const dailyDetails = {
      ...details(),
      startDate: today,
      endDate: today,
      weekdays: [1, 2, 3, 4, 5, 6, 7],
    };
    await actor(12);
    await rows("select set_my_school_route_willingness(true)");
    await actor(13);
    await rows("select set_my_school_route_willingness(true)");
    await actor(10);
    await save(dailyDetails, {
      route: dayRoute,
      state: "assigned",
      driver: id(30),
      vehicle: id(40),
    });
    await save(
      { ...dailyDetails, direction: "return", name: "TEST RETURN JOURNEY" },
      { route: returnDayRoute, state: "assigned", driver: id(30), vehicle: id(40) },
    );
    await save(dailyDetails, {
      route: otherDriverRoute,
      state: "assigned",
      driver: id(31),
      vehicle: id(40),
    });
    const yesterday = (
      await rows("select ((now() at time zone 'America/New_York')::date-1)::text as day")
    )[0].day;
    await save(
      { ...dailyDetails, startDate: yesterday, endDate: yesterday },
      { route: expiredDayRoute, state: "assigned", driver: id(30), vehicle: id(40) },
    );
    await actor(13);
    await assert.rejects(
      rows("select start_my_school_journey($1,1,$2)", [dayRoute, randomUUID()]),
      /Assigned route unavailable/,
    );
    await actor(12);
    await rows("select set_my_school_route_willingness(false)");
    const startKey = randomUUID();
    const start = async (key = startKey, rev = 1) =>
      (await rows("select start_my_school_journey($1,$2,$3) as id", [dayRoute, rev, key]))[0].id;
    await assert.rejects(start(randomUUID(), 99), /Route changed/);
    const daily = await start();
    await actor(13);
    await assert.rejects(
      rows("select start_my_school_journey($1,1,$2)", [otherDriverRoute, randomUUID()]),
      /vehicle has an active school journey/,
    );
    await actor(12);
    await assert.rejects(
      rows("select start_my_school_journey($1,1,$2)", [returnDayRoute, randomUUID()]),
      /Finish your active school journey/,
    );
    await assert.rejects(
      rows("select start_my_school_journey($1,1,$2)", [expiredDayRoute, randomUUID()]),
      /does not serve today/,
    );
    assert.equal(await start(), daily, "same retry never creates a second journey");
    assert.equal(
      await start(randomUUID()),
      daily,
      "new request for same day also uses the existing journey",
    );
    const update = async (action, stop, rev, key = randomUUID()) =>
      (
        await rows("select update_my_school_journey($1,$2,$3,$4,$5) as id", [
          daily,
          rev,
          action,
          stop,
          key,
        ])
      )[0].id;
    await assert.rejects(update("finish", null, 1), /Resolve every student/);
    await assert.rejects(update("dropoff", 2, 1), /before drop-off/);
    await assert.rejects(update("pickup", -1, 1), /Choose a journey stop/);
    const pickupKey = randomUUID();
    await update("pickup", 0, 1, pickupKey);
    assert.equal(await update("pickup", 0, 1, pickupKey), daily);
    await assert.rejects(update("absent", 1, 1, pickupKey), /Retry details changed/);
    await assert.rejects(update("absent", 1, 1), /Journey changed/);
    await actor(13);
    await assert.rejects(update("absent", 1, 2), /Daily journey unavailable/);
    assert.equal((await rows("select my_school_journeys() as data"))[0].data.journeys.length, 0);
    await actor(11);
    await assert.rejects(
      rows("select school_journeys_workspace($1)", [id(1)]),
      /staff access required/,
    );
    await actor(10);
    const staffDay = (await rows("select school_journeys_workspace($1) as data", [id(1)]))[0].data;
    assert.equal(staffDay.length, 1);
    assert.equal(staffDay[0].stop_states[0], "picked_up");
    assert.deepEqual(staffDay[0].corrections, []);
    const correctionKey = randomUUID();
    const correct = (state, reason, rev = 2, key = correctionKey, stop = 0) =>
      rows("select correct_school_journey_staff($1,$2,$3,$4,$5,$6) as id", [
        daily,
        rev,
        stop,
        state,
        reason,
        key,
      ]);
    await assert.rejects(correct("pending", "driver_reported_error", 1), /Journey changed/);
    await assert.rejects(correct("pending", "free_text"), /valid correction status and reason/);
    await assert.rejects(correct("pending", "driver_reported_error", 2, randomUUID(), 2), /student pickup/);
    await actor(12);
    await assert.rejects(
      rows("select correct_school_journey_staff($1,2,0,'pending','driver_reported_error',$2)", [daily, randomUUID()]),
      /staff access required/,
    );
    await actor(11);
    await assert.rejects(
      rows("select correct_school_journey_staff($1,2,0,'pending','driver_reported_error',$2)", [daily, randomUUID()]),
      /staff access required/,
      "a real reviewer from another tenant cannot correct the journey",
    );
    await actor(10);
    assert.equal((await correct("pending", "driver_reported_error"))[0].id, daily);
    assert.equal((await correct("pending", "driver_reported_error"))[0].id, daily, "lost-response retry is idempotent");
    await assert.rejects(correct("absent", "driver_reported_error"), /Retry details changed/);
    const correctedDay = (await rows("select school_journeys_workspace($1) as data", [id(1)]))[0].data;
    assert.deepEqual(correctedDay[0].stop_states, ["pending", "pending", "pending", "pending"]);
    assert.equal(correctedDay[0].revision, 3);
    assert.equal(correctedDay[0].corrections.length, 1);
    assert.equal(correctedDay[0].corrections[0].pickupStopIndex, 0);
    assert.equal(correctedDay[0].corrections[0].reasonCode, "driver_reported_error");
    await save(
      { ...dailyDetails, name: "TEST REVISED TOMORROW" },
      { route: dayRoute, rev: 1, state: "archived" },
    );
    await actor(12);
    let snapshot = (await rows("select my_school_journeys() as data"))[0].data.journeys[0];
    assert.equal(
      snapshot.details.name,
      dailyDetails.name,
      "active snapshot survives recurring edits/archive",
    );
    assert.equal(snapshot.driver_profile_id, id(30));
    assert.equal(await start(), daily, "lost start response recovers even after template archive");
    await update("pickup", 0, 3);
    await update("absent", 1, 4);
    snapshot = (await rows("select my_school_journeys() as data"))[0].data.journeys[0];
    assert.deepEqual(snapshot.stop_states, ["picked_up", "absent", "pending", "absent"]);
    await assert.rejects(update("absent", 0, 5), /already recorded/);
    await assert.rejects(update("finish", null, 5), /Resolve every student/);
    await update("dropoff", 2, 5);
    const finishKey = randomUUID();
    await update("finish", null, 6, finishKey);
    await update("finish", null, 6, finishKey);
    snapshot = (await rows("select my_school_journeys() as data"))[0].data.journeys[0];
    assert.equal(snapshot.state, "completed");
    assert.equal(snapshot.revision, 7);
    assert.ok(snapshot.finished_at);
    await assert.rejects(update("pickup", 0, 7), /already finished/);
    const finishedAt = snapshot.finished_at;
    await actor(10);
    assert.equal((await correct("dropped_off", "late_status_entry", 7, randomUUID(), 1))[0].id, daily);
    await assert.rejects(correct("pending", "driver_reported_error", 8, randomUUID(), 1), /finished journey/);
    snapshot = (await rows("select school_journeys_workspace($1) as data", [id(1)]))[0].data[0];
    assert.equal(snapshot.state, "completed");
    assert.equal(snapshot.finished_at, finishedAt, "staff correction never reopens a finished journey");
    assert.deepEqual(snapshot.stop_states, ["picked_up", "picked_up", "dropped_off", "dropped_off"]);
    assert.equal(snapshot.corrections.length, 2);
    await actor(12);
    const second = (
      await rows("select start_my_school_journey($1,1,$2) as id", [returnDayRoute, randomUUID()])
    )[0].id;
    assert.notEqual(second, daily, "return journey is a distinct same-day occurrence");
    for (const [index, stop] of [0, 1].entries())
      await rows("select update_my_school_journey($1,$2,'absent',$3,$4)", [
        second,
        index + 1,
        stop,
        randomUUID(),
      ]);
    await rows("select update_my_school_journey($1,3,'finish',null,$2)", [second, randomUUID()]);
    await actor(10);
    await save(
      { ...dailyDetails, direction: "return", name: "TEST RETURN JOURNEY" },
      { route: returnDayRoute, rev: 1, state: "archived" },
    );
    await save(
      { ...dailyDetails, startDate: yesterday, endDate: yesterday },
      { route: expiredDayRoute, rev: 1, state: "archived" },
    );
    assert.equal(
      (await rows("select school_journeys_workspace($1,$2) as data", [id(1), today]))[0].data[0]
        .state,
      "completed",
    );
    for (const table of ["school_daily_journeys", "school_daily_events"]) {
      await assert.rejects(rows(`select * from ${table}`), /permission denied/);
      await assert.rejects(rows(`delete from ${table}`), /permission denied/);
    }
    await db.exec("reset role");
    for (const role of ["anon", "authenticated", "service_role"]) {
      await db.exec(`set role ${role}`);
      await assert.rejects(rows("select * from school_daily_events"), /permission denied/);
      if (role === "authenticated") {
        await rows("select set_config('request.jwt.claim.sub','',false)");
        await assert.rejects(
          rows("select correct_school_journey_staff($1,8,1,'pending','driver_reported_error',$2)", [daily, randomUUID()]),
          /staff access required/,
        );
      } else {
        await assert.rejects(
          rows("select correct_school_journey_staff($1,8,1,'pending','driver_reported_error',$2)", [daily, randomUUID()]),
          /permission denied/,
        );
      }
      await assert.rejects(
        rows("select school_daily_audit(null,'started',null)"),
        /permission denied/,
      );
      await db.exec("reset role");
    }
    assert.equal(
      (
        await rows("select count(*)::int n from school_daily_events where journey_id=$1", [daily])
      )[0].n,
      8,
    );
    await assert.rejects(
      rows("update school_daily_journeys set details='{}' where journey_id=$1", [daily]),
      /snapshot is immutable/,
    );
    await assert.rejects(db.exec("truncate school_daily_events"), /history is immutable/);
    await assert.rejects(
      db.exec("update school_daily_events set payload='{}'"),
      /history is immutable/,
    );
    await assert.rejects(db.exec("delete from school_daily_events"), /history is immutable/);
    await db.exec("set role anon");
    await assert.rejects(rows("select my_school_journeys()"), /permission denied/);
    await db.exec("reset role");
    assert.equal(
      (
        await rows(
          "select count(*)::int n from pg_class where relname in ('school_daily_journeys','school_daily_events') and relrowsecurity",
        )
      )[0].n,
      2,
    );
    await actor(10);
    for (const table of [
      "school_routes",
      "school_route_revisions",
      "school_route_driver_preferences",
    ]) {
      await assert.rejects(rows(`select * from ${table}`), /permission denied/);
      await assert.rejects(rows(`delete from ${table}`), /permission denied/);
    }
    assert.equal(await save(details(), { rev: 3, state: "archived" }), 4);
    await actor(12);
    assert.equal(
      (await rows("select my_driver_school_routes() as result"))[0].result.routes.length,
      0,
    );
    await db.exec("reset role; set role anon");
    await assert.rejects(rows("select my_driver_school_routes()"), /permission denied/);
    await db.exec("reset role");
    await assert.rejects(
      rows("update school_route_revisions set payload='{}'"),
      /history is immutable/,
    );
    await assert.rejects(
      db.exec("truncate school_route_revisions cascade"),
      /history is immutable/,
    );
    assert.equal(
      (
        await rows("select count(*)::int n from school_route_revisions where route_id=$1", [
          routeId,
        ])
      )[0].n,
      4,
    );
    assert.equal(
      (
        await rows(
          "select count(*)::int n from pg_class where relname in ('school_routes','school_route_revisions','school_route_driver_preferences') and relrowsecurity",
        )
      )[0].n,
      3,
    );
    const audits = await rows("select metadata from tenant_audit_events");
    assert.ok(
      audits.every(
        (a) =>
          !JSON.stringify(a.metadata).includes("TEST STUDENT") &&
          !JSON.stringify(a.metadata).includes("ROAD"),
      ),
    );
    const correctionEvents = await rows(
      "select payload from school_daily_events where payload->>'action'='staff_correct'",
    );
    assert.equal(correctionEvents.length, 2);
    assert.ok(
      correctionEvents.every(
        (event) =>
          !JSON.stringify(event.payload).includes("TEST STUDENT") &&
          !JSON.stringify(event.payload).includes("ROAD"),
      ),
    );
    const correctionAudits = await rows(
      "select reason,metadata from tenant_audit_events where event_name='school_journey.staff_corrected'",
    );
    assert.equal(correctionAudits.length, 2);
    assert.ok(
      correctionAudits.every(
        (event) =>
          event.reason.includes("status (") &&
          !JSON.stringify(event.metadata).includes("TEST STUDENT") &&
          !JSON.stringify(event.metadata).includes("ROAD"),
      ),
    );
    await db.exec(`update auth.users set email_confirmed_at=null where id='${id(12)}'`);
    await actor(12);
    await assert.rejects(rows("select my_driver_school_routes()"), /Verified active/);
    await assert.rejects(rows("select my_school_journeys()"), /Verified active/);
    await assert.rejects(start(), /Verified active/);
    await assert.rejects(update("finish", null, 4, finishKey), /Verified active/);
    await db.exec("reset role");
    await db.exec(`update auth.users set email_confirmed_at=now() where id='${id(12)}';
      update tenants set status='suspended' where tenant_id='${id(1)}'`);
    await actor(12);
    await assert.rejects(rows("select my_school_journeys()"), /Active Driver/);
    await actor(10);
    await assert.rejects(
      rows("select school_journeys_workspace($1)", [id(1)]),
      /staff access required/,
    );
    console.log(
      "PASS: actual assignment/daily/correction migrations; cross-tenant reviewer and Driver denial, anonymous/private-helper controls, idempotent and stale-version correction checks, resolved-state correction after finish, immutable events and privacy-safe audit.",
    );
  } finally {
    await db.close();
  }
}
main().catch((e) => {
  console.error(e.stack || e.message);
  process.exitCode = 1;
});
