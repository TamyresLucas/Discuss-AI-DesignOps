# Setting up the weekly Stable sign-off

1. **Settings** `.claude/ds-stable-review.json` (see the skill), committed; the `state` file git-ignored.
2. **Notes file** with the system's rules: what Stable means, the reaction rule, what needs sign-off, the maintainer exception if any, and the date to review the process.
3. **Labels** in the design-system repo: `gh label create <needed>` and `gh label create <notNeeded>`.
4. **CI check** (optional, recommended): a workflow on `pull_request` with `types: [opened, synchronize, reopened, labeled, unlabeled]` that fails when the PR changes component source (not stories or tests) or token values and carries neither label (or both). `ds-change` adds the label when the repo has these settings.
5. **Review meeting:** a recurring calendar event titled `meetingTitle` on `meetingDay`, with transcription on (Google Meet: transcripts are saved to the organizer's Drive).
6. **Schedule:** a local scheduled task every weekday morning in the design-system checkout running `/ds-stable-review`. Each day does only its own step plus the daily checks, so running daily is safe; a missed day can be caught up with `--day <weekday>`.
7. **Dry run** once against the real channel before `firstRound`: `/ds-stable-review --dry-run --day <postDay>`.
