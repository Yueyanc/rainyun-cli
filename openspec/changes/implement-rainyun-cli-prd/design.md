## Context

The current CLI is a TypeScript ESM Node CLI developed with Bun. It already has authentication, basic RCS commands, partial firewall CRUD, and a large RCA command block, but most implementation lives in `src/index.ts`. The PRD requires broad product coverage and automation-safe behavior across many RainYun product families.

RainYun public API coverage is uneven. Some endpoints are visible from public docs and SDKs; other website capabilities are visible in the console/docs but do not have reliable public endpoint definitions. The implementation must make supported commands useful without inventing unsafe or misleading behavior for unknown endpoints.

## Goals / Non-Goals

**Goals:**

- Provide a modular CLI architecture with small command registration modules.
- Cover the PRD's MVP and high-priority product commands where public endpoint shapes are known or can be safely expressed as generic request bodies.
- Keep all data commands compatible with `--json`, quiet mode, and non-TTY automation.
- Require confirmation for destructive, billable, or state-changing operations.
- Keep the user-provided real API key out of files, logs, and command examples.

**Non-Goals:**

- Fully reverse-engineer private RainYun console APIs.
- Execute real destructive or billable verification calls without an explicitly approved test resource.
- Replace RainYun's web console with rich interactive flows.
- Add a new CLI framework or runtime dependency during this change.

## Decisions

1. **Modular command registration**

   Each product area will register commands through a function such as `registerRcsCommands(program, ctx)`. Shared behavior lives in a CLI context that exposes `request`, `withSpinner`, `output`, validation, standard pagination options, confirmation, and JSON file helpers.

   Alternatives considered: keep appending to `src/index.ts`. This is faster short-term but makes PRD-scale coverage difficult to review and maintain.

2. **Endpoint confidence levels**

   Commands backed by known endpoints will call those endpoints directly. Commands whose public endpoint shape is uncertain will either be omitted from executable behavior or implemented as explicit JSON-body passthroughs only when the path is known and the user supplies the body.

   Alternatives considered: guess endpoint paths from product names. This risks confusing users and accidentally mutating resources through wrong assumptions.

3. **State-changing command safety**

   Mutating commands require interactive confirmation or `--yes`. Billable commands additionally use action-specific confirmation text where practical.

   Alternatives considered: only require confirmation for deletes. The PRD includes purchases, renewals, expansion, and lifecycle operations, so broader confirmation is safer.

4. **Generic helpers for similar products**

   RCS, RGS, RVH, RBM, ROS, CDN, domain, and SSL commands share list/detail/create/delete patterns. Helper functions should reduce duplication while preserving product-specific names and flags.

   Alternatives considered: fully generic `product` command. That would be terse but less discoverable and less aligned with the PRD.

5. **Verification strategy**

   Automated checks will include TypeScript type checking, build, help smoke tests, and safe read-only API smoke tests. Destructive and paid calls remain unverified against real resources unless the user explicitly approves a disposable resource.

## Risks / Trade-offs

- [Risk] Public API endpoint names may differ from PRD labels. → Mitigation: keep command modules small and centralize endpoint constants so corrections are localized.
- [Risk] Broad command coverage could outpace real test coverage. → Mitigation: add help smoke tests and read-only checks first; isolate mutating request body builders for future unit tests.
- [Risk] Generic JSON passthroughs are less user-friendly than first-class flags. → Mitigation: use them only for complex or uncertain endpoint bodies and document them clearly.
- [Risk] Real API keys can leak through verbose logs or examples. → Mitigation: never write keys to artifacts, keep auth status masked, and avoid echoing request headers.

## Migration Plan

1. Introduce CLI context and command modules while preserving existing command names.
2. Move existing auth, RCS, firewall, RCA, raw, doctor, and completion behavior into modules.
3. Add product commands from the PRD in prioritized groups.
4. Update README and PRD notes to reflect supported and unsupported commands.
5. Verify with typecheck, build, help smoke tests, and safe read-only API calls.

Rollback is straightforward because the npm bin and compiled entry remain `dist/index.js`; if needed, revert the command-module refactor and keep the old `src/index.ts` shape.

## Open Questions

- Which RainYun product operations should be treated as billable beyond obvious buy/renew/create/expand actions?
- Which test resources, if any, may be used for live mutating validation?
- Should unsupported website-only capabilities appear as hidden commands, documented gaps, or explicit `raw` examples?
