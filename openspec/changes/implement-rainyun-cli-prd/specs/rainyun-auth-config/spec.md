## ADDED Requirements

### Requirement: Authentication management
The CLI SHALL allow users to log in with a RainYun API key, inspect masked authentication status, and clear stored credentials.

#### Scenario: Masked auth status
- **WHEN** a user runs `rainyun auth status`
- **THEN** the CLI reports whether authentication is configured without printing the full API key

### Requirement: Configuration inspection
The CLI SHALL expose commands for reading, writing, and locating local configuration while honoring environment variable overrides.

#### Scenario: Config path lookup
- **WHEN** a user runs `rainyun config path`
- **THEN** the CLI prints the active local config path as business output

### Requirement: Diagnostics and platform status
The CLI SHALL provide diagnostics and safe platform status commands for checking local setup and RainYun service availability.

#### Scenario: Doctor command
- **WHEN** a user runs `rainyun doctor --json`
- **THEN** the CLI returns valid JSON describing runtime, config path, credential presence, and API base URL
