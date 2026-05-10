## Why

rainyun-cli has a broad PRD but only a small portion is implemented, and the current command implementation is concentrated in one file. This change turns the PRD into an organized, automation-safe CLI implementation that covers the high-value RainYun product surfaces exposed by public APIs while keeping destructive and billable actions guarded.

## What Changes

- Refactor the CLI into a modular command architecture with shared helpers for API calls, pagination options, confirmation, JSON file loading, and option validation.
- Keep Bun as the development runner and Node-compatible `tsc` output as the npm distribution path.
- Implement PRD command coverage for authentication, config, diagnostics, platform status, account/billing placeholders where public API availability is uncertain, point renewal, RCS, RGS, RCA, ROS, RVH, RBM, CDN, domain DNS, and SSL.
- Preserve `--json`, `--quiet`, non-TTY safety, and stdout/stderr separation for automation.
- Require explicit confirmation for destructive, billable, or state-changing commands unless `--yes` is provided.
- Update README and PRD-related docs to match the implemented command surface.

## Capabilities

### New Capabilities

- `cli-architecture`: Modular command registration and shared CLI runtime behavior.
- `rainyun-auth-config`: Authentication, config inspection, diagnostics, and platform status.
- `rainyun-product-operations`: Product command coverage across RCS, RGS, RCA, RVH, RBM, ROS, CDN, domain DNS, SSL, billing, and renewal.
- `automation-safety`: JSON output, non-interactive behavior, confirmations, exit codes, and safe handling of secrets.

### Modified Capabilities

- None.

## Impact

- Affected code: `src/index.ts`, new command modules under `src/commands/`, shared helpers under `src/cli/` or `src/lib/`, README, and OpenSpec artifacts.
- Affected APIs: RainYun public API endpoints under `/product/**`, `/user/**` where available, `/status`, and raw passthrough calls.
- Dependencies: no new runtime dependency is expected; Bun remains the development toolchain and TypeScript remains the build tool.
- Safety: real API keys must not be committed or echoed, and real destructive/paid API calls should not be executed during implementation verification unless the user explicitly authorizes a test resource.
