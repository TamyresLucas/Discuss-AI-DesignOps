# Keep branches few and short-lived

This follows trunk-based development, the practice DORA's research links to faster, more reliable delivery. Branches last hours to a day or two, merge into `main` often, and are deleted once merged. Long-lived branches drift, conflict and get forgotten.

## Rules
1. **A branch exists only for an open PR.** Push a branch only with a PR (open it as a draft at the first push if the work isn't ready). A pushed branch with no PR is a loose end.
2. **One change, one branch, small.** Aim to merge within a day; split work that would take longer into PRs that each stand alone. Don't start a second branch on the same component while one is open: add to the open one.
3. **Merged → deleted, in both places.** The repo should delete a PR's branch on merge (`gh api repos/<repo> -q .delete_branch_on_merge` is `true`; if not, tell the user it's a one-click repo setting). After a merge, delete the local copy too: `git switch main && git pull --ff-only && git branch -d <branch>` (or `-D` once `gh pr view <branch> --json state` says `MERGED`, for a squash merge).
4. **Abandoned → closed and deleted.** A PR that won't merge is closed with one line saying why, and its branch deleted (`gh pr close <n> --delete-branch`). This needs the PR author's word unless the PR is your own from this session.
5. **Stale → raised, not left.** An open PR with no new commit for `branchMaxAgeDays` (setting, default 3) is reported to its author with the next step: finish, split or close.
6. **Bots' branches belong to the bot.** A release bot's branch (`releaseBranch`) comes back after each release; never delete it yourself.

## Pruning (what `ds-status` reports, and the cleanup it proposes)
- `git fetch --prune` first, so deleted remote branches stop showing.
- **Safe to delete:** branches fully merged into `main` (`git branch -r --merged origin/main`, `git branch --merged main`) and branches whose PR is `MERGED` (squash merges don't show as merged to git). No open PR may point at them.
- **Ask first:** a branch with commits not in `main` and no merged PR is somebody's work. List it with its author and last commit date; delete only on the user's word.
- Never delete `main`, the `releaseBranch`, the checked-out branch, or one with uncommitted work.
- Deleting remote branches can't be undone from here (commits stay in `main` if they were merged): list them, then delete on the user's word, unless the request already asked for that cleanup.

Sources: [DORA, Trunk-based development](https://dora.dev/capabilities/trunk-based-development/); [AWS DevOps Guidance, Keep feature branches short-lived](https://docs.aws.amazon.com/wellarchitected/latest/devops-guidance/dl.scm.2-keep-feature-branches-short-lived.html); [Atlassian, Trunk-based development](https://www.atlassian.com/continuous-delivery/continuous-integration/trunk-based-development).
