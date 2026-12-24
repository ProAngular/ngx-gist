# Releasing

Merging a pull request that changes the version in `package.json` releases the
package. Nobody tags or publishes by hand.

## Making a release

1. Work on a branch named for the version, such as `v22.1.0`. The major version
   matches the Angular major that the package supports.
2. Set the version with `npm version 22.1.0 --no-git-tag-version`, which updates
   `package.json` and `package-lock.json`.
3. Open a pull request to `main` titled `vX.Y.Z - Short description` and wait
   for the Verify workflow to pass. If the branch is behind `main`, update it
   first, so the checks run on the code that gets released.
4. Squash merge it.

The Release workflow then creates the `vX.Y.Z` tag and publishes that tag to npm
with provenance, and to GitHub Packages. If the tag already exists it stops
without publishing. It does not run the checks again, so nothing may reach
`main` without passing them on a pull request.

If publishing fails after the tag was created, fix the cause and use "Re-run
failed jobs" on that run. A new run finds the tag and publishes nothing.

## Names that have to stay

- The Release workflow is in `on-merge-main-deploy-npmjs.yml`. The workflow
  signs in to npm through
  [trusted publishing](https://docs.npmjs.com/trusted-publishers), and npm
  trusts it by that file name. If you rename the file, change the trusted
  publisher in the settings of the package on npmjs.com too.
- The job in `verify.yml` is called `verify_pull_request`, because the rules of
  the `main` branch require a check with that name.
