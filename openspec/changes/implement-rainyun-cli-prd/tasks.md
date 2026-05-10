## 1. Architecture

- [x] 1.1 Introduce a shared CLI context and helper layer for output, spinners, confirmation, validation, standard query options, and JSON file bodies.
- [x] 1.2 Split command registration out of `src/index.ts` into focused modules while preserving existing command names.

## 2. Platform And Safety

- [x] 2.1 Implement auth, config, doctor, platform status, raw, completion guidance, and safe account/billing placeholders or read-only commands where public endpoints are available.
- [x] 2.2 Ensure `--json`, `--quiet`, non-TTY behavior, exit codes, and secret masking remain consistent across all commands.

## 3. Product Commands

- [x] 3.1 Complete RCS commands including list, detail, plans, OS images, lifecycle, create, release, renew, auto-renew, and firewall CRUD.
- [x] 3.2 Complete RCA commands for regions, activation, projects, metrics, disk, IP, SFTP, backup targets, raindrops, and app templates.
- [x] 3.3 Add PRD command groups for RGS, RVH, RBM, ROS, CDN, domain DNS, SSL, and point renewal using known endpoints or explicit JSON-body passthroughs for complex known paths.

## 4. Documentation And Verification

- [x] 4.1 Update README and PRD notes so implemented commands, safety behavior, and unsupported public-API gaps are clear.
- [x] 4.2 Run typecheck, build, help smoke tests, OpenSpec alignment checks, and safe read-only API smoke tests without executing destructive or billable operations.
