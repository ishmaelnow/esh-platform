// Actual migration in a disposable embedded PostgreSQL database. No cloud/provider access.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { PGlite } = require("../../tmp/native-push-sql/node_modules/@electric-sql/pglite");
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
    await assert.rejects(db.exec("truncate school_route_revisions"), /history is immutable/);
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
    await db.exec(`update auth.users set email_confirmed_at=null where id='${id(12)}'`);
    await actor(12);
    await assert.rejects(rows("select my_driver_school_routes()"), /Verified active/);
    console.log(
      "PASS: actual school-route migration, variable group sizes/multiple schools, scoped access, opt-in, sticky manual assignment, retry/revision checks, immutable history and privacy-safe audit.",
    );
  } finally {
    await db.close();
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
