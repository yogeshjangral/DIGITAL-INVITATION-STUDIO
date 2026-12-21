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

## December 19 recovery check

Run `npm.cmd run test:postgres` without a backup argument to use fictional records. After checking SQLite session invalidation, the rehearsal adds a new PostgreSQL session. The custom dump skips session data and restores into an empty database in one transaction. The source retains its session. The restored table is empty. The test compares the schema's table and view names and checks the rows of every other relation by digest.

The restored application login can register an ordinary user, read the public release and hide it through a moderation record with the next sequence ID. Rolling back restores visibility. The test checks that the role lacks administrator assignment, event ownership changes, inbox message edits and table-level audit update, delete and truncate grants. Only the separate HTTP test database grants administrator updates for fixture setup.

The first restore uses the source cluster and its existing login. A second restore starts an independent temporary cluster without the application role and ignores archived owners and permissions. The source changes after backup. One owner deletes a scheduled draft with a retry. Another cancels a release while keeping the private draft.

### Recovery journal

In the disposable source database the two fictional changes, their ordered records and a checkpoint commit together after the dump. The checkpoint contains the dump hash, expected count and batch checksum. The rehearsal temporarily removes the last entry and requires export to fail, then rolls back that deliberate test change. A clean export writes the records and then the checkpoint to separate files outside the dump. A fresh Node process reads both files, checks the dump and validates the ordered records before restore.

The journal tests in `npm.cmd run test:local` cover a missing or incomplete checkpoint, the wrong backup, truncated or altered data, missing and extra entries, duplicate or reordered positions and unsupported fields. The test uses a fixed two-operation format and removes the files with the temporary cluster. It does not provide a continuous production journal, independent off-site storage or protection against replacement of both files.

### Recovery conflicts

The journal records before and after fingerprints for each fictional change. Each fingerprint covers the event, scheduled copy, retry, release history, publication acceptances and notices. An exact match to the earlier state permits replay. An exact match to the later state skips that change. Any other state rolls back the batch and leaves the conflicting rows untouched.

The test changes the owner, retry count, event revision, draft content and scheduled time in separate trials. It also inserts an unexpected release and removes a queue entry without completing cancellation. Each trial verifies the application role is absent and discards its deliberately injected change. In an actual recovery, leave the site offline and investigate differences against trusted records before retrying.

The test also starts from a partially applied batch, then rehearses clean replay and a repeated run. A deletion removes the queued publication and retry by cascade. A cancellation keeps the private event and records one notice. The test compares all remaining rows with the updated source before provisioning a new restricted login and repeating the access checks.

Only after those checks does the second temporary cluster rename its restored database to the local application name. Six Node processes exercise the scheduler's startup tick under the restricted login.

1. The first process exits after it sees the guest copy, publication acceptance and notification inside the transaction, before commit. The parent locks the invitation and checks that its draft, revision, publication flag, queued copy and retry match the original state. No release, acceptance, notification or guest copy may survive for that job.
2. The parent holds the invitation lock until PostgreSQL reports two new workers waiting for event locks. Both workers selected the same due retry. The parent releases the lock and each worker must finish its own startup tick.
3. A fourth process checks that the outcome persists. The due retry must publish the confirmed copy once, keep later edits private and record one matching acceptance and notification. A damaged copy must fail once, a future copy must remain queued and the deleted invitation must stay absent. The existing delay notice for the deleted invitation remains historical.
4. The fifth worker advances its own clock to the future invitation's due time. PostgreSQL commits the release. A test wrapper then throws once in place of the successful result the scheduler would receive. Expect a scheduler warning. The parent reads through an independent connection and verifies the confirmed content, private draft, consent time, digest and publication time.
5. The sixth worker starts one simulated minute later. The release revision, acceptance ID, notice ID, content and timestamps must match the previous read. Neither published invitation may have a queue entry or retry.

The simulation withholds confirmation from the scheduler after the database driver has received a successful commit. The separate outage exercise below also closes a real connection. Production recovery still needs durable records outside the backup, review of unresolved conflicts, encrypted storage, controlled rollout and measured recovery times.

### Temporary PostgreSQL outage

After the six startup checks, the parent stops only the second disposable cluster. A separate worker starts with PostgreSQL offline. Its first schema query must encounter a refused connection before the parent starts the database. The application waits for a valid schema before serving requests.

The same worker schedules a fictional copy and runs the publication clock every half second. After its first tick the parent stops the second cluster again. The worker advances its local clock to the due time. The parent waits for a refused queue query before starting the same database on the same port.

The worker must reconnect through its existing pool, select the overdue job and complete another queue scan. The test checks the guest copy, private draft, single release, original consent and single publication notice. The damaged job must stay failed. Expect warnings about the disconnected idle client and failed queries while the server is offline. This exercise keeps the application running and uses a controlled database shutdown.

### Lost commit response

The worker queues one more fictional release. Before sending COMMIT the test pauses reads on the transaction socket. Another connection must see the published invitation before the test closes that socket. The driver reports a connection error. The adapter preserves that error and removes the client from the pool. The next tick must find no ready jobs. A new transaction verifies one release, the private draft, matching consent, one notification and no retry. The test covers a committed write with an unread response. It does not simulate a database crash during the commit.

## December 18 evidence

On Windows with Node 26.15.0 and PostgreSQL 17.6, the milestone 01 backup had seven empty tables and lacked three newer evidence tables. Its file hash was unchanged. A second rehearsal used two fictional owners, three events, one reply, two acceptance records, one moderation record, an inbox ticket, two messages and a subscription. Only the eligible published invitation was visible.

The [rehearsal](../server/postgres/rehearse.mjs) verified rollback after a rejected reply, refusal of a second import, sequence advancement, invalidated sessions, rejection of missing publication evidence and matching rows after dump and restore into a separate database. HTTP tests on both engines exercised login, owner isolation, publication, moderation, guest replies and inbox behavior. The PostgreSQL test also changed a working card without changing the guest release. The Angular proxy smoke check passed. The review build, 35 Angular tests and 7 SQLite API and rights tests passed. Recheck on supported Node before production.

The owner approved pg for local development. The lockfile pins pg 8.23.1 and 13 additional packages from npm with integrity records. pg-int8 and split2 declare ISC, the other additions MIT. Preserve license and copyright notices if distributed. The license check passed for 644 entries. All 41 registered creative assets still need commercial review. No paid provider was used.
