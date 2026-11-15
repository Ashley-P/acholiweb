# Keep one exclusive full-synchronization WAL connection

The local registry uses SQLite WAL with synchronous=FULL and exclusive locking for each file-backed database. An isolated E: drive probe found slow rollback-journal commits (10 writes, median 3,645 ms, maximum 8,752 ms); WAL with FULL reduced that sample to median 858 ms, maximum 959 ms. WAL with NORMAL was faster but was not selected because it reduces power-loss durability. These observations apply to this machine and test conditions, not general performance guarantees.

Exclusive access enforces the accepted one-local-backend architecture and prevents simultaneous application/database-tool connections. It also avoids the concurrent-connection WAL-reset race documented for the installed SQLite 3.51.2; the upstream fix is in 3.51.3 or later. Stop the server before opening the database in another tool or copying it. Revisit the locking policy, driver version and concurrency model together before multi-process or hosted use. See the verification record for normal-restart, second-connection rejection and affected browser-journey results.

Sources inspected 15 November 2026: [SQLite WAL, including WAL-reset bug](https://www.sqlite.org/wal.html), [synchronization behavior](https://www.sqlite.org/pragma.html#pragma_synchronous) and [exclusive locking](https://www.sqlite.org/pragma.html#pragma_locking_mode).
