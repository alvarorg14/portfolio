#!/usr/bin/env bash
set -euo pipefail

repository=alvarorg14/portfolio
branch=automation/github-snapshot
snapshot=data/github.snapshot.json
candidate=.artifacts/snapshot-candidate
subject='Refresh public GitHub snapshot'
base=$(git rev-parse HEAD)

manual() {
  printf '%s\n' 'Validated candidate retained. Manual PR required.' | tee -a "${GITHUB_STEP_SUMMARY:?}"
  exit 0
}

[[ "${GITHUB_REPOSITORY:?}" == "$repository" && "${GITHUB_REF:?}" == refs/heads/main && "${GITHUB_SHA:?}" == "$base" ]]
[[ "${GITHUB_EVENT_NAME:?}" == schedule || "$GITHUB_EVENT_NAME" == workflow_dispatch ]]
node scripts/snapshot-candidate.ts verify "$candidate" "$base"

git fetch --no-tags origin refs/heads/main
[[ "$(git rev-parse FETCH_HEAD)" == "$base" ]] || { echo 'Main advanced. Dispatch a fresh validation run.'; exit 1; }

# GitHub CLI may be unable to read PRs when the workflow token is restricted.
if ! pulls=$(gh api "repos/$repository/pulls?state=open&head=alvarorg14:$branch"); then
  manual
fi
[[ "$(jq length <<< "$pulls")" -le 1 ]]
if [[ "$(jq length <<< "$pulls")" -eq 1 ]]; then
  jq -e --arg branch "$branch" --arg repo "$repository" '
    .[0] | .base.ref == "main" and .head.ref == $branch and
    .head.repo.full_name == $repo and .user.login == "github-actions[bot]"
  ' <<< "$pulls" >/dev/null || { echo 'Existing PR requires owner review.'; exit 1; }
fi

old=$(git ls-remote --heads origin "refs/heads/$branch" | cut -f 1)
if [[ -n "$old" ]]; then
  git fetch --no-tags origin "refs/heads/$branch"
  [[ "$(git rev-parse FETCH_HEAD)" == "$old" ]]
  if ! git merge-base --is-ancestor "$old" "$base"; then
    [[ "$(git show -s --format=%s "$old")" == "$subject" ]]
    [[ "$(git show -s --format=%ae "$old")" == '41898282+github-actions[bot]@users.noreply.github.com' ]]
    [[ "$(git rev-list --count "$base..$old")" == 1 ]]
    [[ "$(git diff --name-only "$old^" "$old")" == "$snapshot" ]]
    git merge-base --is-ancestor "$old^" "$base"
  fi
fi
if [[ "$(jq length <<< "$pulls")" -eq 1 ]]; then
  [[ "$(jq -r '.[0].head.sha' <<< "$pulls")" == "$old" ]]
fi

# Leave an identical pending candidate and PR in place.
if [[ -n "$old" ]] && cmp -s \
  <(git show "$old:$snapshot" | jq -S 'del(.snapshotAt)') \
  <(jq -S 'del(.snapshotAt)' "$candidate/github.snapshot.json"); then
  if [[ "$(jq length <<< "$pulls")" -eq 1 ]]; then
    printf 'Candidate already proposed in %s\n' "$(jq -r '.[0].html_url' <<< "$pulls")" >> "$GITHUB_STEP_SUMMARY"
    exit 0
  fi
fi
cp -- "$candidate/github.snapshot.json" "$snapshot"
git add -- "$snapshot"
[[ "$(git diff --cached --name-only)" == "$snapshot" ]]
[[ -z "$(git diff --name-only)" ]]
git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -m "$subject"
[[ "$(git diff --name-only "$base" HEAD)" == "$snapshot" ]]
git fetch --no-tags origin refs/heads/main
[[ "$(git rev-parse FETCH_HEAD)" == "$base" ]] || { echo 'Main advanced. Dispatch a fresh validation run.'; exit 1; }
if ! git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push \
  "--force-with-lease=refs/heads/$branch:$old" origin "HEAD:refs/heads/$branch" > .artifacts/snapshot-push.log 2>&1; then
  if grep -Eiq '403|permission|authentication|protected branch|repository rule' .artifacts/snapshot-push.log; then
    manual
  fi
  echo 'Snapshot branch moved or Git push failed. A fresh run is required.'
  exit 1
fi

if [[ "$(jq length <<< "$pulls")" -eq 1 ]]; then
  printf 'Updated %s\n' "$(jq -r '.[0].html_url' <<< "$pulls")" >> "$GITHUB_STEP_SUMMARY"
elif ! gh pr create --repo "$repository" --head "$branch" --base main --title "$subject" \
  --body 'This PR contains the validated weekly GitHub snapshot. The same candidate passed content, fixture, generation and distribution checks in the maintenance run.' >> "$GITHUB_STEP_SUMMARY"; then
  manual
fi
