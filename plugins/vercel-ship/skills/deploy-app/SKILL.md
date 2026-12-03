---
name: deploy-app
description: Deploy the app in this repo to Vercel production with a record — run its checks, commit and push pending work, deploy, diagnose a stuck or blocked deploy, confirm the live URL serves, tag the deployed commit and log it in the changelog. Use when the user asks to deploy, ship or push it live, or when the repo's own shipping rules say a deploy is due. Not for a question about whether something is live.
---

# Deploy to Vercel production

**Settings.** Read `.claude/deploy.json` in the repo:
```json
{
  "liveUrl": "https://<app>.vercel.app",
  "branch": "main",
  "checks": ["<type-check command>", "<test command>", "<build command>"],
  "tagPrefix": "deploy-",
  "changelog": "CHANGELOG.md",
  "notes": "<path to the project's own deploy notes, optional>"
}
```
Missing: ask the user for each value (the checks from `package.json` scripts; a type-check with `tsc --noEmit` on a solution tsconfig checks nothing, use `tsc -b` or the build), write the file, suggest committing it. **Project rules win:** read the repo's CLAUDE.md shipping rules and the `notes` file first; where they say more (when to deploy, what to hold, extra checks), follow them.

An explicit request to deploy, or the repo's rules applying, authorizes a production deploy of this project. If the request was ambiguous (a remark, a question), confirm first. If the user said to hold, don't.

1. Refuse if `package.json` has a `file:` dependency (a local tarball from a preview): restore the published version first.
2. Run every command in `checks`; all must pass. Report failures; never deploy over them.
3. `git config user.email` must be the person's work address, not a machine default (`*.local`, `*.home`): Vercel **blocks** deployments whose HEAD commit author isn't a verified team member. Commit pending changes with a descriptive message and the attribution trailer, then push to `origin <branch>`.
4. Deploy in the background and poll the log: `vercel deploy --prod --yes > "$TMPDIR/vercel.log" 2>&1 &`, until it shows `Aliased` (usually under a minute). Capture the Production and Aliased URLs. Don't rely on `timeout` (absent on macOS) or pipe the deploy through `head`/`grep` in the foreground.
   **Stuck at "Building…" for over ~2 minutes:** find out why first: `vercel ls`, `vercel api /v13/deployments/<url>` (`readyState`, `readyStateReason`). `BLOCKED` ("the commit author doesn't have permission") means the author email is wrong: fix it, add a correctly authored commit (never rewrite pushed history), remove the blocked deployment, deploy again. An old CLI hides this as `UNKNOWN`, so keep it current (`npm i -g vercel@latest`). Only if it is stuck with no reason: `vercel alias ls` to see which deployment the live alias serves (never remove that one), `vercel remove <stuck urls you created> --yes`, deploy again; don't pile up retries.
5. Confirm `curl -s -o /dev/null -w '%{http_code}' <liveUrl>` is `200`, then **load the live UI in a browser** and check it renders (a 200 doesn't prove the app works). A team-scoped deployment URL redirecting to a login is expected.
6. Record it: tag the deployed commit `<tagPrefix>YYYY-MM-DD` (add `-2`, `-3` … if taken) and push the tag. If `changelog` is set, add under today's date `- **Deployed** <tag>: <short hash> to <liveUrl>, <n> commits since the last deploy tag` (`git describe --tags --match '<tagPrefix>*' --abbrev=0` gives the previous), commit and push it (docs only, no second deploy).
7. Report the URL, the commit and the tag, and whether pushes auto-deploy for this project (if not, say a push alone doesn't ship). Remind the user to hard-refresh.
