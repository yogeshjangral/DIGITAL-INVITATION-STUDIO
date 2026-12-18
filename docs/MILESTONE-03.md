# Milestone 03 · Local PostgreSQL and recovery

The existing Angular UI and Node API can run against two stores. The approved Royal Indian homepage is scheduled for milestone 04.

## Run locally

Use a configured checkout with development dependencies, Node 22.14+ in the 22 line or Node 24, and PostgreSQL 17 command-line tools on PATH. The PostgreSQL commands need initdb, pg_ctl, psql, pg_dump and pg_restore and permission to start a loopback server. The rehearsal creates its own password, temporary data directory and database port. It does not use the installed service or request the user's database password.

| Command | Purpose |
| --- | --- |
| `npm.cmd start` | Normal SQLite development on 4200 with API on 4317 |
| `npm.cmd run start:postgres` | Disposable PostgreSQL on [4201](http://127.0.0.1:4201/) with API on 4318. Use fictional information only. Stop with Ctrl+C. |
| `npm.cmd run test:postgres` | Isolated migration, failure injection, recovery and HTTP integration tests |
| `npm.cmd run test:postgres -- --smoke` | Start the PostgreSQL app, check the Angular proxy through /api/me, then stop |
| `npm.cmd run test:postgres -- --backup "C:\private\copy.sqlite"` | Additionally rehearse against a consistent private SQLite backup. Use a copy made with SQLite backup, never the live file. |

The temporary store starts empty each time. Normal shutdown stops the test cluster and removes its directory. A forced termination may leave private temporary files. Do not put backups or credentials in Git. Stop the temporary service and use the default command to return to SQLite. No records flow back to SQLite.

## Implementation and boundaries

- [Shared storage](../server/store.mjs) selects SQLite by default and serializes access around transactions. The [TypeScript adapter](../server/postgres/store.mts) uses parameter binding and one pooled connection per transaction. Node runs it by stripping types. The existing HTTP handler remains JavaScript. This milestone did not add a separate backend type-checking pipeline.
- [Schema 1](../server/postgres/001.sql) preserves event IDs, ownership, moderation history, acceptance hashes, replies, tickets and subscriptions. Confirmed PostgreSQL publication writes a release in the same transaction. Guest reads use the latest confirmed card and enforce current visibility. Existing explicit unpublish behavior stays intact. The future private autosave editor, ordering, jobs and product entitlements are separate roadmap work.
- The disposable app role has limited table privileges. Only the integration test role receives permission to promote a fictional admin. The API uses separate cookie names for the two stores. No persistent PostgreSQL provisioner, production credential or cutover was created.
- [Import](../server/postgres/import.mjs) opens a read-only SQLite snapshot, checks integrity, foreign keys, known tables and field order, requires empty targets and compares every copied row by digest. Sessions are invalidated. Missing legacy consent or moderation tables block live records. A mismatched latest acceptance hash aborts the import. Resolve exceptions privately before retrying. No payment history is inferred.

## December 18 evidence

On Windows with Node 26.15.0 and PostgreSQL 17.6, the milestone 01 backup had seven empty tables and lacked three newer evidence tables. Its file hash was unchanged. A second rehearsal used two fictional owners, three events, one reply, two acceptance records, one moderation record, an inbox ticket, two messages and a subscription. Only the eligible published invitation was visible.

The [rehearsal](../server/postgres/rehearse.mjs) verified rollback after a rejected reply, refusal of a second import, sequence advancement, invalidated sessions, rejection of missing publication evidence and matching rows after dump and restore into a separate database. HTTP tests on both engines exercised login, owner isolation, publication, moderation, guest replies and inbox behavior. The PostgreSQL test also changed a working card without changing the guest release. The Angular proxy smoke check passed. The review build, 35 Angular tests and 7 SQLite API and rights tests passed. Recheck on supported Node before production.

The owner approved pg for local development. The lockfile pins pg 8.23.1 and 13 additional packages from npm with integrity records. pg-int8 and split2 declare ISC, the other additions MIT. Preserve license and copyright notices if distributed. The license check passed for 644 entries. All 41 registered creative assets still need commercial review. No paid provider was used.
