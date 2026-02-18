# Flotilla — Snowclaw-enhanced Nostr community client

# Install dependencies
install:
    pnpm install

# Run dev server
dev:
    pnpm dev

# Build for production
build:
    pnpm build

# Build and deploy (restart static server)
deploy: build
    sudo systemctl restart flotilla-snowclaw
    @echo "✅ Flotilla deployed and restarted"
    @sleep 2
    @systemctl status flotilla-snowclaw-snowclaw --no-pager | head -15

# Restart service only
restart:
    sudo systemctl restart flotilla-snowclaw

# Show service status and recent logs
status:
    @systemctl status flotilla-snowclaw-snowclaw --no-pager | head -15
    @echo "---"
    @journalctl -u flotilla-snowclaw --no-pager -n 20

# Follow live logs
logs:
    journalctl -u flotilla-snowclaw -f

# Stop service
stop:
    sudo systemctl stop flotilla-snowclaw

# Type check
check:
    pnpm check

# Lint
lint:
    pnpm lint

# Format changed files
format:
    pnpm format

# Format all files
format-all:
    pnpm format:all

# Rebase on upstream (coracle/flotilla)
rebase:
    git fetch upstream
    git rebase upstream/main
    @echo "✅ Rebased on upstream"
