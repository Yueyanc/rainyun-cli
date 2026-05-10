## ADDED Requirements

### Requirement: RCS cloud server operations
The CLI SHALL support RCS list, detail, plans, OS image listing, create, lifecycle, release, renewal, auto-renewal, and firewall CRUD commands where public endpoints are known.

#### Scenario: RCS firewall CRUD is discoverable
- **WHEN** a user runs `rainyun rcs firewall --help`
- **THEN** the CLI lists commands for listing, adding, updating, and deleting firewall rules

### Requirement: RCA cloud application operations
The CLI SHALL support RCA region, activation, project, metrics, disk, IP, SFTP, backup target, raindrop, and app template commands.

#### Scenario: RCA project list
- **WHEN** a user runs `rainyun rca projects list --json`
- **THEN** the CLI calls the RCA project list endpoint with valid standard pagination options

### Requirement: Additional product operations
The CLI SHALL expose product commands for RGS, RVH, RBM, ROS, CDN, domain DNS, SSL, billing, and point renewal according to PRD priorities and known endpoint availability.

#### Scenario: Product help discovery
- **WHEN** a user runs top-level `rainyun --help`
- **THEN** the CLI lists product command groups for RCS, RGS, RCA, RVH, RBM, ROS, CDN, domain, SSL, billing, and renewal

### Requirement: Unknown or complex body operations
The CLI SHALL support JSON-body input for commands whose endpoint is known but whose request body is too complex or product-specific for stable first-class flags.

#### Scenario: JSON body command
- **WHEN** a user runs a supported command with `--file body.json`
- **THEN** the CLI reads valid JSON from the file and sends it as the request body, or exits with code 2 for invalid JSON
