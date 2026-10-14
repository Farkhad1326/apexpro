import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  committedTemplate,
  integrityFixture,
  persisted,
  rawTemplate,
  type IntegrityFixture,
} from "./program-integrity-fixture";
import type {
  StoredPlan,
  Tracking,
} from "@/features/programs/domain/contracts";
import {
  publicationIssues,
  planInput,
} from "@/features/programs/domain/contracts";
import {
  saveProgram,
  transitionProgram,
} from "@/features/programs/server/service";

let f: IntegrityFixture;
beforeAll(async () => {
  f = await integrityFixture();
});
afterAll(async () => {
  await f?.close();
});

async function rejected(
  work: (c: PoolClient) => Promise<unknown>,
  message: string,
  code = "23514",
) {
  const c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    await expect(
      (async () => {
        await work(c);
        await c.query("SET CONSTRAINTS ALL IMMEDIATE");
        await c.query("COMMIT");
      })(),
    ).rejects.toMatchObject({
      code,
      message: expect.stringContaining(message),
    });
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
}

it("atomically constructs, seals and publishes a complete reviewed template", async () => {
  const p = f.plan();
  expect(publicationIssues(p)).toEqual([]);
  const { pid, rid } = await committedTemplate(f, p);
  const [state] = await persisted(f, pid);
  expect(state.program.status).toBe("published");
  expect(state.publication.revision_id).toBe(rid);
  expect(state.revisions[0]).toMatchObject({
    sealed: true,
    reviewed_by: f.uid,
  });
  expect(state.days).toHaveLength(1);
  expect(state.entries).toHaveLength(1);
});

it("matches JavaScript trim and UTF-16 editorial lengths for Unicode and whitespace", async () => {
  for (const value of [
    "",
    "\t\n\u00a0\uFEFF",
    "\u2000abc\u3000",
    "😀".repeat(40),
    "  A😀İı\v ",
    "x".repeat(4000),
  ]) {
    const row = (
      await f.pool.query(
        "SELECT program_trim($1) AS trimmed, program_text_length($1) AS length",
        [value],
      )
    ).rows[0];
    expect(row.trimmed).toBe(value.trim());
    expect(row.length).toBe(value.trim().length);
  }
});

it("supports DML-only non-owner runtime saves and publication without TRUNCATE or DDL privileges", async () => {
  const role = `apexpro_test_runtime_${randomUUID().replaceAll("-", "")}`;
  await f.pool.query(
    `CREATE ROLE "${role}" NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT`,
  );
  const c = await f.pool.connect();
  let pid: string | undefined;
  try {
    await c.query(`GRANT USAGE ON SCHEMA public TO "${role}"`);
    await c.query(
      `GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO "${role}"`,
    );
    await c.query("BEGIN");
    await c.query(`SET LOCAL ROLE "${role}"`);
    const privileges = await c.query(
      "SELECT c.relname, has_table_privilege(current_user,c.oid,'TRUNCATE') AS truncate, has_schema_privilege(current_user,'public','CREATE') AS ddl, c.relowner=(SELECT oid FROM pg_roles WHERE rolname=current_user) AS owner FROM pg_class c WHERE c.relname=ANY($1::text[])",
      [
        [
          "training_program",
          "program_revision",
          "program_day",
          "planned_exercise",
          "template_publication",
        ],
      ],
    );
    expect(privileges.rows).toHaveLength(5);
    for (const row of privileges.rows)
      expect(row).toMatchObject({ truncate: false, ddl: false, owner: false });
    pid = (await rawTemplate(c, f)).pid;
    await c.query("COMMIT");
    expect((await persisted(f, pid))[0].program.status).toBe("published");
    await c.query("BEGIN");
    await c.query(`SET LOCAL ROLE "${role}"`);
    await expect(c.query("TRUNCATE planned_exercise")).rejects.toMatchObject({
      code: "42501",
    });
    await c.query("ROLLBACK");
    expect((await persisted(f, pid))[0].entries).toHaveLength(1);
    await c.query("BEGIN");
    await c.query(`SET LOCAL ROLE "${role}"`);
    await c.query(
      "CREATE TEMP TABLE program_revision AS SELECT * FROM public.program_revision WHERE program_id=$1",
      [pid],
    );
    await c.query("UPDATE pg_temp.program_revision SET sealed=false");
    await expect(
      c.query(
        "UPDATE public.planned_exercise SET sets=NULL WHERE revision_id=(SELECT id FROM pg_temp.program_revision)",
      ),
    ).rejects.toMatchObject({
      code: "23514",
      message: "Sealed program revision",
    });
    await c.query("ROLLBACK");
    expect((await persisted(f, pid))[0].entries).toHaveLength(1);
  } finally {
    await c.query("ROLLBACK");
    await c.query(`REVOKE ALL ON ALL TABLES IN SCHEMA public FROM "${role}"`);
    await c.query(`REVOKE USAGE ON SCHEMA public FROM "${role}"`);
    await c.query(`DROP ROLE "${role}"`);
    c.release();
  }
});

for (const [field, value] of [
  ["sets", -1],
  ["sets", 51],
  ["repsMin", 0],
  ["repsMax", 1001],
  ["restSeconds", -1],
  ["restSeconds", 3601],
  ["targetRir", 11],
] as const)
  it(`isolates numeric constraint ${field}=${value} with valid mutable parents`, async () => {
    const p = f.plan();
    // A demonstrably successful baseline establishes all parents/snapshots first.
    const ref = await committedTemplate(f, p);
    const before = await persisted(f, ref.pid);
    p.days[0]!.exercises[0]!.prescription[field] = value;
    const c = await f.pool.connect();
    try {
      await c.query("BEGIN");
      await expect(
        rawTemplate(c, f, p, { pid: ref.pid, version: 2 }),
      ).rejects.toMatchObject({ code: "23514", constraint: "planned_bounds" });
    } finally {
      await c.query("ROLLBACK");
      c.release();
    }
    expect(await persisted(f, ref.pid)).toEqual(before);
  });

for (const statement of [
  "TRUNCATE planned_exercise",
  "TRUNCATE template_publication",
  "TRUNCATE program_day CASCADE",
  "TRUNCATE program_revision CASCADE",
  "TRUNCATE training_program CASCADE",
  "TRUNCATE program_day, planned_exercise",
] as const)
  it(`rejects ${statement} with FK/guard protection and preserves all persisted state`, async () => {
    const { pid } = await committedTemplate(f);
    const before = await persisted(f, pid);
    if (
      statement === "TRUNCATE planned_exercise" ||
      statement === "TRUNCATE program_day, planned_exercise"
    ) {
      await rejected(
        (c) => c.query(statement),
        "cannot truncate a table referenced in a foreign key constraint",
        "0A000",
      );
      // CASCADE reaches the unchanged Stage 5 trigger even with new dependents.
      await rejected(
        (c) => c.query(`${statement} CASCADE`),
        "Protected program structures cannot be truncated",
      );
    } else
      await rejected(
        (c) => c.query(statement),
        "Protected program structures cannot be truncated",
      );
    expect(await persisted(f, pid)).toEqual(before);
  });

for (const statement of [
  "TRUNCATE exercise CASCADE",
  "TRUNCATE auth_user CASCADE",
])
  it(`rejects upstream ${statement} without changing program state`, async () => {
    const { pid } = await committedTemplate(f);
    const before = await persisted(f, pid);
    // Existing catalog guards may execute before the new program guards.
    await rejected(
      (c) => c.query(statement),
      statement.includes("auth_user")
        ? "Security audit history is append-only"
        : "Exercise identity must be archived",
      statement.includes("auth_user") ? "P0001" : "23514",
    );
    expect(await persisted(f, pid)).toEqual(before);
  });

it("rejects pointer deletion at commit and at explicit deferred validation", async () => {
  const { pid } = await committedTemplate(f);
  const before = await persisted(f, pid);
  await rejected(async (c) => {
    await c.query("DELETE FROM template_publication WHERE program_id=$1", [
      pid,
    ]);
    expect(
      (
        await c.query(
          "SELECT count(*)::int AS n FROM template_publication WHERE program_id=$1",
          [pid],
        )
      ).rows[0].n,
    ).toBe(0);
  }, "Missing publication");
  const c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    await c.query("DELETE FROM template_publication WHERE program_id=$1", [
      pid,
    ]);
    await expect(c.query("COMMIT")).rejects.toMatchObject({
      code: "23514",
      message: "Missing publication",
    });
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
  expect(await persisted(f, pid)).toEqual(before);
});

it("allows deferred pointer replacement within one transaction and rejects published status without a pointer", async () => {
  const ref = await committedTemplate(f);
  const before = await persisted(f, ref.pid);
  const c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    await c.query("DELETE FROM template_publication WHERE program_id=$1", [
      ref.pid,
    ]);
    await c.query(
      "INSERT INTO template_publication(program_id,revision_id,reviewed_by,published_at) VALUES ($1,$2,$3,$4)",
      [ref.pid, ref.rid, f.uid, before[0].publication.published_at],
    );
    await c.query("SET CONSTRAINTS ALL IMMEDIATE");
    await c.query("COMMIT");
    expect(await persisted(f, ref.pid)).toEqual(before);
    await c.query("BEGIN");
    const draft = await rawTemplate(c, f, f.plan(), { publish: false });
    await c.query("COMMIT");
    const draftState = await persisted(f, draft.pid);
    await rejected(
      (tx) =>
        tx.query("UPDATE training_program SET status='published' WHERE id=$1", [
          draft.pid,
        ]),
      "Missing publication",
    );
    expect(await persisted(f, draft.pid)).toEqual(draftState);
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
});

it("rejects a pointer to another program's valid reviewed revision through the composite FK", async () => {
  const a = await committedTemplate(f),
    b = await committedTemplate(f);
  const before = await persisted(f, a.pid);
  const c = await f.pool.connect();
  try {
    await c.query("BEGIN");
    await expect(
      c.query(
        "UPDATE template_publication SET revision_id=$2 WHERE program_id=$1",
        [a.pid, b.rid],
      ),
    ).rejects.toMatchObject({
      code: "23503",
      constraint: "publication_revision_fk",
    });
  } finally {
    await c.query("ROLLBACK");
    c.release();
  }
  expect(await persisted(f, a.pid)).toEqual(before);
});

it("rejects reassignment before validating either otherwise valid parent", async () => {
  const a = await committedTemplate(f),
    b = await committedTemplate(f);
  const beforeA = await persisted(f, a.pid),
    beforeB = await persisted(f, b.pid);
  await rejected(async (c) => {
    await c.query("DELETE FROM template_publication WHERE program_id=$1", [
      b.pid,
    ]);
    await c.query(
      "UPDATE template_publication SET program_id=$2, revision_id=$3 WHERE program_id=$1",
      [a.pid, b.pid, b.rid],
    );
  }, "Immutable publication parent");
  expect(await persisted(f, a.pid)).toEqual(beforeA);
  expect(await persisted(f, b.pid)).toEqual(beforeB);
});

it("validates the real publication pointer even when session temporary tables impersonate its parents", async () => {
  const ref = await committedTemplate(f),
    before = await persisted(f, ref.pid);
  await rejected(async (c) => {
    await c.query(
      "CREATE TEMP TABLE training_program AS SELECT * FROM public.training_program WHERE id=$1",
      [ref.pid],
    );
    await c.query(
      "CREATE TEMP TABLE template_publication AS SELECT * FROM public.template_publication WHERE program_id=$1",
      [ref.pid],
    );
    await c.query(
      "DELETE FROM public.template_publication WHERE program_id=$1",
      [ref.pid],
    );
  }, "Missing publication");
  expect(await persisted(f, ref.pid)).toEqual(before);
});

it("rejects structurally empty real revisions even when temporary tables supply fake days", async () => {
  const ref = await committedTemplate(f),
    before = await persisted(f, ref.pid);
  await rejected(async (c) => {
    await c.query(
      "CREATE TEMP TABLE program_day AS SELECT * FROM public.program_day WHERE revision_id=$1",
      [ref.rid],
    );
    const p = f.plan();
    p.days = [];
    const next = await rawTemplate(c, f, p, { pid: ref.pid, version: 2 });
    await c.query("UPDATE pg_temp.program_day SET revision_id=$1", [next.rid]);
  }, "Publication requires nonempty bilingual days");
  expect(await persisted(f, ref.pid)).toEqual(before);
});

type InvalidCase = {
  label: string;
  message: string;
  mode?: Tracking;
  change: (p: StoredPlan) => void;
};
const invalidCases: InvalidCase[] = [
  {
    label: "no days",
    message: "nonempty bilingual days",
    change: (p) => {
      p.days = [];
    },
  },
  {
    label: "an empty day",
    message: "nonempty bilingual days",
    change: (p) => {
      p.days[0]!.exercises = [];
    },
  },
  {
    label: "missing AZ day label",
    message: "nonempty bilingual days",
    change: (p) => {
      p.days[0]!.nameAz = "\t\u00a0";
    },
  },
  {
    label: "missing objective",
    message: "metadata incomplete",
    change: (p) => {
      p.objective = null;
    },
  },
  {
    label: "missing provenance",
    message: "metadata incomplete",
    change: (p) => {
      p.provenance = "";
    },
  },
  {
    label: "stale exercise version",
    message: "canonical snapshot ineligible",
    change: (p) => {
      Object.values(p.snapshots)[0]!.version++;
    },
  },
  {
    label: "incorrect snapshot name",
    message: "canonical snapshot ineligible",
    change: (p) => {
      Object.values(p.snapshots)[0]!.names = {
        ...Object.values(p.snapshots)[0]!.names,
        en: "Forged name",
      };
    },
  },
  {
    label: "incorrect tracking snapshot",
    message: "canonical snapshot ineligible",
    change: (p) => {
      Object.values(p.snapshots)[0]!.tracking = "load_reps";
    },
  },
];
for (const mode of [
  "reps",
  "load_reps",
  "assisted_reps",
  "duration",
  "distance_duration",
] as const) {
  invalidCases.push({
    label: `${mode} missing sets`,
    mode,
    message: "prescriptions incomplete",
    change: (p) => {
      p.days[0]!.exercises[0]!.prescription.sets = null;
    },
  });
  invalidCases.push({
    label: `${mode} missing tracking target`,
    mode,
    message: "prescriptions incomplete",
    change: (p) => {
      const v = p.days[0]!.exercises[0]!.prescription;
      if (["reps", "load_reps", "assisted_reps"].includes(mode))
        v.repsMin = v.repsMax = null;
      else v.durationSeconds = null;
    },
  });
}
invalidCases.push({
  label: "distance_duration missing distance",
  mode: "distance_duration",
  message: "prescriptions incomplete",
  change: (p) => {
    p.days[0]!.exercises[0]!.prescription.distanceMeters = null;
  },
});
for (const locale of ["az", "en"] as const)
  for (const key of [
    "name",
    "description",
    "audience",
    "limitations",
    "reviewNotes",
  ] as const)
    invalidCases.push({
      label: `${locale} missing ${key}`,
      message: "editorial content incomplete",
      change: (p) => {
        p.translations[locale][key] = "";
      },
    });
for (const { label, message, mode, change } of invalidCases)
  it(`independently rejects publication with ${label} and rolls back all nested records`, async () => {
    const p = f.plan(mode);
    expect(publicationIssues(p)).toEqual([]);
    const valid = await committedTemplate(f, p);
    const before = await persisted(f, valid.pid);
    change(p);
    await rejected(
      (c) => rawTemplate(c, f, p, { pid: valid.pid, version: 2 }),
      message,
    );
    expect(await persisted(f, valid.pid)).toEqual(before);
  });

for (const option of ["sealed", "reviewed", "reviewTime"] as const)
  it(`rejects an otherwise complete ${option === "sealed" ? "unsealed" : "unreviewed"} publication`, async () => {
    const ref = await committedTemplate(f);
    const before = await persisted(f, ref.pid);
    await rejected(
      (c) =>
        rawTemplate(c, f, f.plan(), {
          pid: ref.pid,
          version: 2,
          [option]: false,
        }),
      option === "sealed"
        ? "Missing sealed program head"
        : option === "reviewed"
          ? "Invalid template publication"
          : "Publication requires sealed reviewed revision",
    );
    expect(await persisted(f, ref.pid)).toEqual(before);
  });

it("keeps the old public revision through an incomplete draft, then atomically replaces it with a new eligible revision", async () => {
  const ref = await committedTemplate(f);
  const draft = f.plan();
  draft.days = [];
  const saved = await saveProgram(
    f.db,
    f.actor,
    { id: ref.pid, version: 1 },
    planInput(draft),
    true,
  );
  expect(saved).toMatchObject({ ok: true });
  let [state] = await persisted(f, ref.pid);
  expect(state.program.version).toBe(2);
  expect(state.publication.revision_id).toBe(ref.rid);
  const complete = await saveProgram(
    f.db,
    f.actor,
    { id: ref.pid, version: 2 },
    planInput(f.plan()),
    true,
  );
  expect(complete).toMatchObject({ ok: true });
  const pub = await transitionProgram(
    f.db,
    f.actor,
    { id: ref.pid, version: 3 },
    "publish",
    true,
  );
  expect(pub).toMatchObject({ ok: true });
  [state] = await persisted(f, ref.pid);
  expect(state.program.version).toBe(4);
  expect(state.publication.revision_id).toBe(state.revisions[3].id);
  expect(state.publication.revision_id).not.toBe(ref.rid);
});

for (const statement of [
  "UPDATE program_revision SET sealed=false WHERE id=$1",
  "UPDATE program_revision SET reviewed_by=NULL WHERE id=$1",
  "DELETE FROM program_day WHERE revision_id=$1",
  "DELETE FROM planned_exercise WHERE revision_id=$1",
  "UPDATE planned_exercise SET sets=NULL WHERE revision_id=$1",
  "INSERT INTO program_day(revision_id,id,position,name,name_az) VALUES ($1,gen_random_uuid(),1,'New','Yeni')",
])
  it(`rejects mutation of published revision: ${statement}`, async () => {
    const ref = await committedTemplate(f);
    const before = await persisted(f, ref.pid);
    await rejected(
      (c) => c.query(statement, [ref.rid]),
      statement.includes("program_revision")
        ? "Immutable program revision"
        : "Sealed program revision",
    );
    expect(await persisted(f, ref.pid)).toEqual(before);
  });

it("requires matching pointer reviewer and rejects a personal publication", async () => {
  const ref = await committedTemplate(f);
  const uid = (
    await f.pool.query(
      "INSERT INTO auth_user(name,email) VALUES ('Other',$1) RETURNING id",
      [`${randomUUID()}@example.com`],
    )
  ).rows[0].id;
  const before = await persisted(f, ref.pid);
  await rejected(
    (c) =>
      c.query(
        "UPDATE template_publication SET reviewed_by=$2 WHERE program_id=$1",
        [ref.pid, uid],
      ),
    "Invalid template publication",
  );
  await rejected(
    (c) =>
      c.query(
        "UPDATE training_program SET kind='personal',owner_id=$2,slug=NULL,status='draft' WHERE id=$1",
        [ref.pid, f.uid],
      ),
    "Invalid template publication",
  );
  expect(await persisted(f, ref.pid)).toEqual(before);
});

it("archives a published template with retained publication history", async () => {
  const ref = await committedTemplate(f);
  const before = await persisted(f, ref.pid);
  expect(
    await transitionProgram(
      f.db,
      f.actor,
      { id: ref.pid, version: 1 },
      "archive",
      true,
    ),
  ).toMatchObject({ ok: true });
  const [state] = await persisted(f, ref.pid);
  expect(state.program.status).toBe("archived");
  expect(state.publication).toEqual(before[0].publication);
  expect(state.revisions.slice(0, 1)).toEqual(before[0].revisions);
});

for (const operation of ["archive", "publish"] as const)
  it(`serializes pointer deletion against a concurrent ${operation} on separate connections`, async () => {
    const ref = await committedTemplate(f);
    const a = await f.pool.connect(),
      b = await f.pool.connect();
    try {
      await a.query("BEGIN");
      await b.query("BEGIN");
      await a.query("SELECT id FROM training_program WHERE id=$1 FOR UPDATE", [
        ref.pid,
      ]);
      await expect(
        b.query("DELETE FROM template_publication WHERE program_id=$1", [
          ref.pid,
        ]),
      ).rejects.toMatchObject({ code: "55P03" });
      await b.query("ROLLBACK");
      if (operation === "archive")
        await a.query(
          "UPDATE training_program SET status='archived' WHERE id=$1",
          [ref.pid],
        );
      else await rawTemplate(a, f, f.plan(), { pid: ref.pid, version: 2 });
      await a.query("COMMIT");
      const [state] = await persisted(f, ref.pid);
      expect(state.program.status).toBe(
        operation === "archive" ? "archived" : "published",
      );
      expect(state.publication.revision_id).toBe(
        operation === "archive" ? ref.rid : state.revisions[1].id,
      );
    } finally {
      await a.query("ROLLBACK");
      await b.query("ROLLBACK");
      a.release();
      b.release();
    }
  });

for (const isolation of ["REPEATABLE READ", "SERIALIZABLE"])
  it(`rejects a stale ${isolation} pointer deletion after concurrent archival`, async () => {
    const ref = await committedTemplate(f);
    const a = await f.pool.connect(),
      b = await f.pool.connect();
    try {
      await a.query(`BEGIN ISOLATION LEVEL ${isolation}`);
      await a.query("SELECT * FROM training_program WHERE id=$1", [ref.pid]);
      await b.query(
        "UPDATE training_program SET status='archived' WHERE id=$1",
        [ref.pid],
      );
      await expect(
        a.query("DELETE FROM template_publication WHERE program_id=$1", [
          ref.pid,
        ]),
      ).rejects.toMatchObject({ code: "40001" });
    } finally {
      await a.query("ROLLBACK");
      a.release();
      b.release();
    }
    const [state] = await persisted(f, ref.pid);
    expect(state.program.status).toBe("archived");
    expect(state.publication.revision_id).toBe(ref.rid);
  });

for (const winner of ["publish", "archive"] as const)
  it(`orders concurrent publication and archival with ${winner} first, using an observed database lock`, async () => {
    const ref = await committedTemplate(f);
    const a = await f.pool.connect();
    let pending: ReturnType<typeof transitionProgram> | undefined;
    try {
      await a.query("BEGIN");
      const blocker = (await a.query("SELECT pg_backend_pid() AS pid")).rows[0]
        .pid;
      // Match the application lock order; the competing reviewer has its own
      // identity, so the observed contention is specifically the program row.
      await a.query("SELECT id FROM auth_user WHERE id=$1 FOR UPDATE", [f.uid]);
      await a.query("SELECT id FROM training_program WHERE id=$1 FOR UPDATE", [
        ref.pid,
      ]);
      pending = transitionProgram(
        f.db,
        f.competingActor,
        { id: ref.pid, version: 1 },
        winner === "publish" ? "archive" : "publish",
        true,
      );
      let queued = false;
      for (let i = 0; i < 200; i++) {
        const waiters = await f.pool.query(
          "SELECT 1 FROM pg_stat_activity WHERE $1=ANY(pg_blocking_pids(pid))",
          [blocker],
        );
        if (waiters.rowCount) {
          queued = true;
          break;
        }
      }
      expect(queued).toBe(true);
      if (winner === "publish")
        await rawTemplate(a, f, f.plan(), { pid: ref.pid, version: 2 });
      else
        await a
          .query(
            "UPDATE training_program SET status='archived',version=2 WHERE id=$1",
            [ref.pid],
          )
          .then(async () => {
            await rawTemplate(a, f, f.plan(), {
              pid: ref.pid,
              version: 2,
              publish: false,
            });
          });
      await a.query("COMMIT");
      expect(await pending).toMatchObject({
        ok: false,
        error: { code: "CONFLICT" },
      });
      const [state] = await persisted(f, ref.pid);
      expect(state.program.status).toBe(
        winner === "publish" ? "published" : "archived",
      );
      expect(state.program.version).toBe(2);
      expect(state.publication.revision_id).toBe(
        winner === "publish" ? state.revisions[1].id : ref.rid,
      );
      expect(state.days).toHaveLength(2);
      expect(state.entries).toHaveLength(2);
    } finally {
      await a.query("ROLLBACK");
      a.release();
      await pending;
    }
  });

it("rejects archived canonical exercises on new publication while retaining historical snapshots", async () => {
  const p = f.plan(),
    ref = await committedTemplate(f, p);
  const eid = Object.values(p.snapshots)[0]!.exerciseId;
  await f.pool.query("UPDATE exercise SET status='archived' WHERE id=$1", [
    eid,
  ]);
  const before = await persisted(f, ref.pid);
  await rejected(
    (c) => rawTemplate(c, f, p, { pid: ref.pid, version: 2 }),
    "canonical snapshot ineligible",
  );
  expect(await persisted(f, ref.pid)).toEqual(before);
  expect(
    await transitionProgram(
      f.db,
      f.actor,
      { id: ref.pid, version: 1 },
      "archive",
      true,
    ),
  ).toMatchObject({ ok: true });
});
