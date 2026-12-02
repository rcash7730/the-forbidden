"""The GitHub & Git Manual. Category: "GitHub"."""

GITHUB_MANUAL = [
    {
        "slug": "ghm-01-git-basics",
        "category": "GitHub",
        "title": "GitHub Manual Ch.1 — Git Fundamentals",
        "summary": "Init, clone, stage, commit, and the mental model of Git's three areas.",
        "body": """**The three areas**
- **Working directory** — your actual files.
- **Staging area (index)** — what will go in the next commit.
- **Repository (.git)** — committed history.

**First-time setup**
```
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
git config --global init.defaultBranch main
git config --list                 # review settings
```

**Start or clone**
```
git init                          # new repo in current folder
git clone https://github.com/user/repo.git
git clone git@github.com:user/repo.git   # via SSH
```

**The core loop**
```
git status                        # what changed
git add file.txt                  # stage one file
git add -p                        # stage interactively (by hunk)
git add .                         # stage everything
git commit -m "feat: add scanner"
git commit -am "fix: typo"        # stage tracked + commit
```

**Inspect**
```
git log --oneline --graph --all --decorate
git diff                          # unstaged changes
git diff --staged                 # staged changes
git show <commit>                 # a specific commit
```

**Undo (safely)**
```
git restore file.txt              # discard working changes
git restore --staged file.txt     # unstage
git reset --soft HEAD~1           # undo last commit, keep changes staged
git reset --hard HEAD~1           # DISCARD last commit + changes (careful)
git revert <commit>               # new commit that undoes an old one
```

**.gitignore (never commit secrets)**
```
# .gitignore
.env
node_modules/
*.key
__pycache__/
```""",
    },
    {
        "slug": "ghm-02-branching-merging",
        "category": "GitHub",
        "title": "GitHub Manual Ch.2 — Branching & Merging",
        "summary": "Create branches, merge, rebase, resolve conflicts, and the feature-branch workflow.",
        "body": """**Branches**
```
git branch                        # list
git branch feat/login             # create
git switch feat/login             # switch (modern)
git switch -c feat/login          # create + switch
git checkout -b feat/login        # older syntax, same effect
git branch -d feat/login          # delete (merged)
git branch -D feat/login          # force delete
```

**Merging**
```
git switch main
git merge feat/login              # merge branch into main
git merge --no-ff feat/login      # keep a merge commit
```

**Rebasing (linear history)**
```
git switch feat/login
git rebase main                   # replay your commits on top of main
git rebase -i HEAD~3              # interactive: squash/reword/reorder
```
Rule: never rebase commits you've already pushed to a shared branch.

**Resolving conflicts**
```
git merge feat/login
# Git marks conflicts with <<<<<<< ======= >>>>>>>
# edit files to resolve, then:
git add conflicted_file
git commit                        # (merge) or git rebase --continue
git merge --abort                 # bail out
```

**Stashing (park work-in-progress)**
```
git stash                         # save & clean working dir
git stash list
git stash pop                     # reapply latest and drop it
git stash apply stash@{1}
```

**The feature-branch workflow**
1. `git switch -c feat/x` off main.
2. Commit small, logical changes.
3. Push and open a Pull Request (Ch.3).
4. Review → merge → delete branch.""",
    },
    {
        "slug": "ghm-03-remotes-prs",
        "category": "GitHub",
        "title": "GitHub Manual Ch.3 — Remotes, Push/Pull & Pull Requests",
        "summary": "Work with remotes, push/pull/fetch, forks, and the GitHub PR lifecycle.",
        "body": """**Remotes**
```
git remote -v                     # list remotes
git remote add origin git@github.com:user/repo.git
git remote set-url origin <newurl>
```

**Push & pull**
```
git push -u origin feat/x         # push & set upstream (first time)
git push                          # subsequent pushes
git pull                          # fetch + merge
git pull --rebase                 # fetch + rebase (cleaner)
git fetch origin                  # download without merging
```

**Forks (contributing to others' repos)**
```
# fork on GitHub, then:
git clone git@github.com:you/repo.git
git remote add upstream git@github.com:original/repo.git
git fetch upstream
git merge upstream/main           # keep your fork current
```

**Pull Requests (PRs) — the review flow**
1. Push your branch: `git push -u origin feat/x`.
2. On GitHub click **Compare & pull request**.
3. Write a clear title + description; link issues with `Closes #12`.
4. Request reviewers; address comments with new commits.
5. Merge (Squash / Rebase / Merge commit) → delete branch.

**GitHub CLI (gh) — do it from the terminal**
```
gh auth login
gh repo clone user/repo
gh pr create --fill
gh pr status
gh pr checkout 42                  # check out someone's PR locally
gh pr merge 42 --squash --delete-branch
gh issue list
```

**Keeping a PR clean**
```
git fetch origin
git rebase origin/main            # update your branch
git push --force-with-lease       # safe force-push after rebase
```""",
    },
    {
        "slug": "ghm-04-auth-ssh-tokens",
        "category": "GitHub",
        "title": "GitHub Manual Ch.4 — Authentication: SSH Keys & Tokens",
        "summary": "Set up SSH keys, personal access tokens, and credential storage securely.",
        "body": """**SSH keys (recommended for push/pull)**
```
ssh-keygen -t ed25519 -C "you@example.com"
# press enter for default path; set a passphrase
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519
cat ~/.ssh/id_ed25519.pub         # copy this
```
Add the public key on GitHub: **Settings → SSH and GPG keys → New SSH key**. Test:
```
ssh -T git@github.com             # "Hi user! You've successfully authenticated"
```

**Personal Access Tokens (PAT) — for HTTPS/API**
GitHub removed password auth. Create a token: **Settings → Developer settings → Personal access tokens → Fine-grained tokens**. Use it as the password when pushing over HTTPS, or:
```
gh auth login                     # easiest, stores a token for you
git config --global credential.helper store   # cache credentials
```

**Signing commits (GPG/SSH) for the "Verified" badge**
```
git config --global commit.gpgsign true
git config --global user.signingkey <KEYID>
# or sign with your SSH key:
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
```

**Security hygiene**
- Never commit tokens/keys — add them to `.gitignore`.
- Scan history for leaks:
```
gitleaks detect --source . -v
trufflehog git file://.
```
- If you leak a secret: **revoke it immediately**, then rewrite history (Ch.6) — rotating the secret matters more than scrubbing it.
- Scope tokens minimally and set expiries.""",
    },
    {
        "slug": "ghm-05-collaboration-actions",
        "category": "GitHub",
        "title": "GitHub Manual Ch.5 — Collaboration & GitHub Actions",
        "summary": "Issues, protected branches, code owners, and CI/CD with GitHub Actions.",
        "body": """**Issues & project management**
- Use **Issues** for bugs/features; reference them in commits: `fix: handle null (#42)`.
- **Labels, Milestones, Projects** organize work.
- Close via commit/PR text: `Closes #42`, `Fixes #7`.

**Protecting the main branch**
Settings → Branches → add a rule for `main`:
- Require a PR before merging.
- Require status checks (CI) to pass.
- Require reviews; dismiss stale approvals.
- Block force-pushes.

**CODEOWNERS**
```
# .github/CODEOWNERS
*.py        @backend-team
/frontend/  @alice @bob
```
Owners are auto-requested for review on matching files.

**GitHub Actions (CI/CD)**
```
# .github/workflows/ci.yml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - run: pip install -r requirements.txt
      - run: pytest -q
```
Triggers (`on:`) can be push, pull_request, schedule (cron), or manual (`workflow_dispatch`).

**Secrets in Actions**
Store tokens in Settings → Secrets and variables → Actions, then:
```
      - run: ./deploy.sh
        env:
          API_KEY: ${{ secrets.API_KEY }}
```
Never echo secrets in logs.

**Useful ready-made actions**
- `actions/checkout`, `actions/setup-node`, `actions/cache`
- `docker/build-push-action`, `softprops/action-gh-release`
- Security: `github/codeql-action`, `gitleaks/gitleaks-action`.""",
    },
    {
        "slug": "ghm-06-recovery-advanced",
        "category": "GitHub",
        "title": "GitHub Manual Ch.6 — Recovery & Advanced Git",
        "summary": "Reflog rescue, cherry-pick, bisect, history rewriting, tags and releases.",
        "body": """**Never lose work: the reflog**
```
git reflog                        # every HEAD movement, even "lost" commits
git checkout <sha>                # inspect a lost commit
git branch rescue <sha>           # recover it to a branch
git reset --hard <sha>            # move a branch back to it
```

**Cherry-pick (grab one commit)**
```
git cherry-pick <sha>             # apply a specific commit here
git cherry-pick A^..B             # a range
```

**Bisect (find the commit that broke it)**
```
git bisect start
git bisect bad                    # current is broken
git bisect good v1.0              # this tag was fine
# Git checks out midpoints; mark each good/bad until found
git bisect reset
```

**Rewriting history (local/private branches)**
```
git rebase -i HEAD~5              # squash/reword/drop commits
git commit --amend                # fix the last commit/message
# Purge a leaked secret from ALL history:
git filter-repo --path secrets.env --invert-paths
```
After rewriting shared history you must `push --force-with-lease` and tell collaborators to re-clone/reset.

**Tags & releases**
```
git tag v1.2.0                    # lightweight
git tag -a v1.2.0 -m "Release 1.2.0"   # annotated
git push origin v1.2.0
git push --tags
gh release create v1.2.0 --notes "Changelog..."   # GitHub release
```

**Submodules & worktrees**
```
git submodule add <url> libs/dep
git submodule update --init --recursive
git worktree add ../hotfix main   # a second working tree for a branch
```

**Cleaning up**
```
git clean -nd                     # preview untracked files to delete
git clean -fd                     # delete them
git gc --prune=now                # garbage-collect
```""",
    },
]
