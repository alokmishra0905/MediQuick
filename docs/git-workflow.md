# Git and version control (Module 3)

## First-time setup
```bash
git init
git add .
git commit -m "chore: initial MediQuick solution"
git branch -M main
git remote add origin https://github.com/<your-user>/MediQuick.git
git push -u origin main
```
Check `git status` before the first commit: `.env`, `node_modules/`, `bin/`, `obj/` and `logs/` must **not** be listed (they are in `.gitignore`).

## Branching strategy (simplified GitHub Flow + develop)
```
main      <- always deployable, protected, only receives merges from develop / hotfix
 └─ develop   <- integration branch, CI must pass
     ├─ feature/cart-stock-validation
     ├─ feature/prescription-upload
     └─ bugfix/order-total-rounding
```
```bash
git checkout develop && git pull
git checkout -b feature/coupon-codes
# ...work in small steps...
git add -p
git commit -m "feat(coupons): validate expiry date on checkout"
git push -u origin feature/coupon-codes
```

## Meaningful commit messages (Conventional Commits)
`feat:` new behaviour - `fix:` bug fix - `docs:` documentation - `test:` tests - `refactor:` no behaviour change - `chore:` tooling.
Examples: `feat(orders): restore stock when an order is cancelled`, `fix(auth): return 401 for deactivated users`.

## Pull request workflow
1. Push the feature branch and open a PR into `develop` (the PR template appears automatically).
2. GitHub Actions (`ci.yml`) builds and tests; the PR cannot be merged while red.
3. At least one teammate reviews (see the checklist in `agile-scrum.md`), the author answers comments with new commits.
4. Squash-merge, delete the branch, close the linked issue (`Closes #12`).
5. Release: PR `develop -> main`, then tag `git tag -a v1.0.0 -m "First release" && git push --tags`.

## Useful commands
```bash
git log --oneline --graph --decorate   # history
git diff --staged                      # what will be committed
git stash / git stash pop              # park work
git rebase develop                     # update a feature branch
git revert <sha>                       # undo a commit safely
```
## Resolving a merge conflict
`git merge develop` -> open the files marked `<<<<<<<` -> keep the right code -> `git add <file>` -> `git commit`.
