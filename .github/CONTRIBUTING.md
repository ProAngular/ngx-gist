# Contributing

Thank you for helping. [Development](../.docs/development.md) explains how to
set up the project and lists its commands. By taking part you agree to the
[Code of Conduct](CODE_OF_CONDUCT.md). Report security problems as described in
[SECURITY.md](SECURITY.md), not in an issue.

## Make a change

1. [Open an issue](https://github.com/ProAngular/ngx-gist/issues) first when the
   change is large, so nobody works for nothing.
2. Create a branch from `main` with a short kebab-case name. Releases use the
   version as the name, such as `v22.1.0`.
3. Make the change together with its tests. Coverage has to stay at 100 percent.
   Write the missing test instead of lowering a threshold or excluding a file.
4. Write commit messages as plain sentences that say what changed, such as
   `Number the lines of local gists.`
5. Open a pull request to `main`. Open it as a draft while you are still working
   on it.

`npm ci` sets up two Git hooks. The first formats and lints the files of each
commit, and the second runs the unit tests before a push. Please do not skip
them with `--no-verify`, because the pull request runs the same checks.

## Checks on a pull request

The Verify workflow runs the audit, format, lint, types, unit tests and both
builds. It has to pass before a merge. A new push stops the checks of the commit
before it. Pull requests are squash merged, so `main` has one commit for each of
them.

## Dependencies

Dependabot only opens security updates, and they run the same checks as every
other pull request. Routine updates are off, because each one would start those
checks. `npm outdated` lists what is newer, and such updates go into a normal
pull request. Nothing is merged automatically. Two kinds of updates need a hand:

- Angular majors go through `npm run update:angular`, which also changes the
  code.
- npm runs install scripts only for the exact versions in `allowScripts`. When
  an update changes one of those packages, look at the new version and then
  approve it with `npm install-scripts approve <package>`.

GitHub Actions are pinned to a full commit SHA with the version in a comment. A
test fails when one is not.

## Releases

See [Releasing](../.docs/releasing.md).
