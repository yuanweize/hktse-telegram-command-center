# Release procedure

1. Merge the reviewed release branch into main; do not bypass failing checks. Increment the package and plugin manifest versions together and update the lockfile.
2. Run npm ci, typecheck, tests, build, and audit. Check npm pack --dry-run for unexpected files. Test the plugin against the intended Paperclip host.
3. First release: authenticate interactively using your own npm account, publish the reviewed beta with npm publish --access public --tag beta, completing npm's 2FA prompt if required. Do not use a long-lived publish token.
4. Configure npm Trusted Publishing for repository yuanweize/paperclip-telegram-command-center, workflow publish.yml, with permission to publish. The GitHub workflow uses OIDC and provenance; do not store NPM_TOKEN in repository secrets.
5. After npm Trusted Publishing is confirmed, enable the registry job with `gh variable set NPM_TRUSTED_PUBLISHING_ENABLED --body true --repo yuanweize/paperclip-telegram-command-center` (or Settings → Secrets and variables → Actions → Variables). Until enabled, the workflow creates verified GitHub assets only.
6. For subsequent releases, create a GitHub release tagged v plus the exact package version, after tests pass. The release workflow checks the exact tag and its ancestry on main, rebuilds, runs tests and audits, attaches the checked TGZ and SHA256SUMS to the GitHub release, then publishes that exact package. Existing assets must match the verified build. A beta goes to the beta dist-tag, not latest. If a version is already published, do not overwrite it; increment the version.

Review and approve release changes as the maintainer. A passing npm audit is not proof of complete application security.
