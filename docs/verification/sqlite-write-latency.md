# SQLite write latency investigation

Assessed 15 November 2026, Europe/London, on this PC with Node v24.14.1 and its
built-in SQLite 3.51.2. This is local diagnostic evidence, not a portable performance
benchmark or a claim about the physical cause of the host's storage latency.

## Actual failure and feedback loop

Two previously passing headless browser journeys failed their existing five-second
expectations. A phone-access denial stayed busy, and a professional-profile save
kept its dialog open. The trace showed the correct actors (`a-steward` and `a-basic`).
The profile save returned HTTP 200 after 5,162 ms; a subscription update took
2,318 ms and a business creation took 1,961 ms. The denial request had not completed
at the assertion cutoff. No teardown failure was reported.

The ranked hypotheses were slow persisted writes, external database-file locking,
and backend computation. A disposable harness called the actual Fastify HTTP
interface with the same request/decision/profile mutations, without a browser.
It measured ten successful writes and three read controls per condition. Conditions
ran sequentially with fresh databases, one connection, the same seed and the same
mutations. PRAGMA values were inspected only in the disposable diagnostic process.

## Measurements before the fix

| Storage and connection policy | Median write | Maximum write | Read controls | Startup |
| --- | ---: | ---: | ---: | ---: |
| E: project scratch, DELETE journal, FULL sync | 3,644.84 ms | 8,752.35 ms | 1.07–4.54 ms | 7,810 ms |
| C: temporary directory, DELETE journal, FULL sync | 6.19 ms | 43.92 ms | 1.21–1.39 ms | 298 ms |
| E: project scratch, WAL journal, FULL sync | 858.24 ms | 959.21 ms | 0.56–0.90 ms | 10,528 ms |
| E: project scratch, WAL journal, NORMAL sync | 0.82 ms | 497.60 ms | 0.30–0.58 ms | 6,092 ms |

The repeated E: delay without a browser and the much faster read controls exclude
an exclusively client-state or screenshot problem. The C: comparison localizes the
large observed cost to storage/path conditions. WAL/FULL reduced the observed write
cost while retaining FULL synchronization. The exact contribution of hardware,
host load, filesystem filters or other processes was not measured.

NORMAL synchronization was an experiment only. It was not selected because its
power-loss durability differs from FULL. SQLite documents the extra WAL commit
synchronization provided by FULL in its
[synchronous PRAGMA reference](https://www.sqlite.org/pragma.html#pragma_synchronous).

## Implemented correction

`src/server/database.ts::openDatabase` now requests file-backed EXCLUSIVE locking
before the first read or WAL access, requires WAL mode, and explicitly keeps
`synchronous=FULL`. Lock acquisition waits up to one second at startup; ordinary
busy timeout remains five seconds after opening. A locked-file failure closes the
failed connection and tells the operator to stop the other AcholiWeb backend.
Unsupported WAL operation fails closed. UNC share paths are rejected; operators
must still use a local filesystem, including when a drive letter could be mapped.

The single-connection policy matters for this installed runtime. SQLite documents
a rare WAL-reset race through version 3.51.2, fixed in 3.51.3, involving multiple
connections writing/checkpointing concurrently. See the official
[WAL-reset bug description](https://www.sqlite.org/wal.html#walresetbug). The local
prototype enforces one file-owning connection instead of claiming this SQLite
version has the fix. Revisit the runtime before allowing multiple database
connections, worker threads or independent backend processes for one file.

Many browser clients can use the one HTTP backend. A second backend or external
SQLite reader/writer must wait until it closes. Stop the backend before opening
the database in external tools or copying its files. WAL can have companion
`-wal` and `-shm` files; copying only the main file while active is not a backup.
Private `:memory:` fixtures do not need file locking or WAL.

## Verification and limits

The permanent public startup/HTTP regression is
`npm test -- tests/database-lifecycle.test.ts`. Before the correction it failed
because a second backend opened the same file. After the correction it passed:
the second open receives the actionable error, the first backend still serves
the edited record, and closing/reopening it retains that edit.

A disposable SQLite check separately confirmed that a read-only second connection
and a writable second connection are both blocked while the owner remains open.
It observed `journal_mode=wal`, `synchronous=2` and `locking_mode=exclusive`, restored
the 500-person baseline through reset, and retained a subsequent edit across normal
close/reopen. These checks do not simulate a power failure or establish hardware
durability. The two original failing browser journeys passed after the correction
using their unchanged five-second expectations: the information-request journey
took 5.7 seconds overall and the subscription journey 9.5 seconds, with two tests
passing in 22.1 seconds including setup/teardown. These are journey durations, not
per-action latency guarantees. No UI expectation timeout was increased for this fix.

Disposable databases and diagnostic helpers are removed after verification. No
production debug instrumentation, relaxed synchronization or timing-based pass
threshold is part of the application.
