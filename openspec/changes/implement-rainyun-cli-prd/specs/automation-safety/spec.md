## ADDED Requirements

### Requirement: Valid structured output
The CLI SHALL keep business data on stdout and logs, spinners, confirmations, warnings, and errors on stderr.

#### Scenario: JSON output remains parseable
- **WHEN** a user runs a data command with `--json`
- **THEN** stdout contains only valid JSON and no spinner text

### Requirement: Non-interactive failure behavior
The CLI SHALL fail fast with exit code 2 when required input or confirmation is missing in non-TTY environments.

#### Scenario: Missing confirmation in automation
- **WHEN** a destructive command is run without `--yes` and stdin is not a TTY
- **THEN** the CLI exits with code 2 and prints an actionable remediation

### Requirement: Destructive and billable action confirmation
The CLI SHALL require explicit confirmation for destructive, billable, or state-changing product actions.

#### Scenario: Delete command confirmation
- **WHEN** a user runs a delete command in an interactive terminal without `--yes`
- **THEN** the CLI asks for action-specific confirmation before sending the API request

### Requirement: Secret masking
The CLI SHALL avoid printing full API keys, tokens, certificate private keys, and other secrets in regular output and diagnostics.

#### Scenario: API key is masked
- **WHEN** authentication status includes an API key
- **THEN** the CLI displays only a masked representation
