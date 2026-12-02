> Reference copy of the backup notes kept on Kyle's box (store `backups/RESTORE.md`). **Stale line:** the "67 tests, 65 pass, 2 fail" figure near the end is old; the current baseline is 96 / 93 / 3 on main 8c48d4b (WORKFLOW.md section 2). The bundles themselves are binary and are not in this repository.

# Restore Tennis101 from a backup bundle

Backups live in this folder and are named `tennis101-<ET date-time>-<mainsha>.bundle`.
They contain every branch and tag that was on origin at backup time, not local worktree branches.

Do **not** force-push `main`. The box cannot push; run push and PR steps from a machine that can.

Dates and timestamps in these backups are America/New_York (ET).

## (a) Restore the whole repo from a bundle

Replace `BUNDLE` with the filename you want (usually the latest in `VERSIONS.md`).

```bash
# From this backups folder, or give an absolute path to the bundle.
BUNDLE=tennis101-YYYYMMDD-HHMM-SHA.bundle
DEST="$HOME/Tennis101-restored"   # pick any empty path

git clone "$BUNDLE" "$DEST"
cd "$DEST"

# Reconnect the GitHub remote (a bundle clone has no remote).
git remote add origin https://github.com/ryanli0819/Tennis101.git

# Confirm you have the backed-up main:
git rev-parse main
git log -1 --oneline main
```

`main` should match the SHA in the bundle filename (and `Current origin/main` in `VERSIONS.md` if this is the latest bundle). Other origin branches and version tags (`v0.2.0`–`v0.11.0`) are already local branches and tags.

To put a broken local clone aside and replace it:

```bash
# Adjust paths. Do this only when you intend to move the existing clone out of the way.
mv /workspace/Tennis101 /workspace/Tennis101-broken
git clone /path/to/backups/"$BUNDLE" /workspace/Tennis101
cd /workspace/Tennis101
git remote add origin https://github.com/ryanli0819/Tennis101.git
```

The shared `/workspace/Tennis101` checkout has many worktrees. Prefer restoring into a new directory unless you have already stopped other work on that clone.

Optional check after a restore:

```bash
git fsck --full --no-dangling
node --test --test-reporter=tap
# On current main the expected result is 67 tests, 65 pass, 2 fail
# (the two known serve-motion failures).
```

## (b) Roll the live site back to any version (PR only — never force-push main)

Pick the SHA from `VERSIONS.md`. These commands create a branch and a pull request. They do **not** rewrite `origin/main`.

### Preferred: restore that version's tree in a new commit, then open a PR

This keeps later history on `main` and makes the game tree identical to the chosen version after the PR is merged.

```bash
cd Tennis101
git fetch origin
SHA=REPLACE_WITH_SHA_FROM_VERSIONS_MD
SHORT=$(git rev-parse --short=7 "$SHA")
SUBJECT=$(git log -1 --format=%s "$SHA")

git checkout -b "restore/${SHORT}" origin/main

# New commit on top of current main, with the tree of $SHA:
RESTORE_COMMIT=$(git commit-tree "$(git rev-parse "${SHA}^{tree}")" -p HEAD \
  -m "Restore the game to ${SHORT}: ${SUBJECT}")
git reset --hard "$RESTORE_COMMIT"

git push -u origin "restore/${SHORT}"
gh pr create --base main --head "restore/${SHORT}" \
  --title "Restore the game to ${SHORT}" \
  --body "Restores the repository tree to ${SHA} (${SUBJECT}) without force-pushing main."
```

Merge that PR on GitHub in the usual way. Do **not** run `git push --force origin main` (or `--force-with-lease` to `main`).

### Alternative: revert every commit after that SHA, then open a PR

Use this when you want explicit revert commits. It can conflict on merge commits.

```bash
cd Tennis101
git fetch origin
SHA=REPLACE_WITH_SHA_FROM_VERSIONS_MD
SHORT=$(git rev-parse --short=7 "$SHA")

git checkout -b "revert-to/${SHORT}" origin/main
git revert --no-edit -m 1 "${SHA}..origin/main"

git push -u origin "revert-to/${SHORT}"
gh pr create --base main --head "revert-to/${SHORT}" \
  --title "Revert main to ${SHORT}" \
  --body "Reverts commits after ${SHA}. Does not force-push main."
```

### Reset branch for local use only

This checks out that version as a branch so you can run or inspect it. Merging it with a regular merge will **not** rewind `main`. Do not force-push it to `main`.

```bash
cd Tennis101
git fetch origin
SHA=REPLACE_WITH_SHA_FROM_VERSIONS_MD
SHORT=$(git rev-parse --short=7 "$SHA")

git checkout -b "run/${SHORT}" "$SHA"
# Run or inspect this version locally.
# To put it on the live site, use the preferred restore-tree PR above.
```

## Making a new backup

From this folder:

```bash
bash ./make-backup.sh
```

The script fetches origin into a temporary mirror (it does not change the shared local clone), writes a new bundle only if `origin/main` has moved since the last bundle, updates `VERSIONS.md`, and clone-tests the new bundle (`main` SHA, `git fsck`, and `node --test`).
