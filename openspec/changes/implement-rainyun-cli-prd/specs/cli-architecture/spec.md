## ADDED Requirements

### Requirement: Modular command registration
The CLI SHALL register product and platform commands through focused modules rather than one monolithic entry file.

#### Scenario: Command module registration
- **WHEN** the CLI starts
- **THEN** auth, config, status, product, raw, doctor, and completion commands are registered through module functions that share a common CLI context

### Requirement: Shared CLI runtime helpers
The CLI SHALL provide shared helpers for API requests, spinner handling, output, confirmation, pagination query options, validation, and JSON file loading.

#### Scenario: Shared pagination options
- **WHEN** a list command omits RainYun `options`
- **THEN** the command sends a standard first-page query object instead of an empty string

### Requirement: Node-compatible Bun development
The CLI SHALL use Bun for local development while preserving Node-compatible compiled output for npm distribution.

#### Scenario: Development and release commands
- **WHEN** maintainers run local development or release checks
- **THEN** `bun run dev`, `bun run lint`, and `npm run build` all remain valid
