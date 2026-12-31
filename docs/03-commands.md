# Commands

Copy the blocks into the Terminal one at a time.

## First commit

Go to the project and install the libraries:

```bash
cd /Users/pk/Documents/Resume/watch_platform
node -v
npm install
```

`node -v` should show 22.12 or newer.

Turn on GitHub Actions. Claude cannot write files to `.github` itself, so they are in `docs/github`. Look through them and move them:

```bash
mkdir -p .github/workflows
mv docs/github/ci.yml .github/workflows/ci.yml
mv docs/github/dependabot.yml .github/dependabot.yml
```

Run all automated checks (tests, types, build, vulnerabilities):

```bash
npm run check
```

If it ends with `found 0 vulnerabilities` and there are no errors, go through the checks in `docs/04-checklist.md`.

Add the files and see what will go into the commit:

```bash
git add .
git status
```

The list **must not contain** `node_modules`, `.next`, `.idea` or `.env` files.

Save and send:

```bash
git commit -m "Add 3D watch configurator with rules and watchmaker room"
git push origin main
```

Then open the **Actions** tab in the repository. A green tick means that everything passed.

## Later changes

It is better to use a separate branch, so that only checked code gets into `main`:

```bash
git switch main
git pull
git switch -c feature/new-watch
```

After making changes:

```bash
npm run check
git add .
git status
git commit -m "Describe the change"
git push -u origin feature/new-watch
```

GitHub will offer to open a pull request. Wait for the green tick, click **Merge** and go back to `main`:

```bash
git switch main
git pull
git branch -d feature/new-watch
```

## Every day

| Command | What it does |
|---|---|
| `npm run dev` | starts the site at http://localhost:3000; stop it with Ctrl+C |
| `npm test` | tests only |
| `npm run check` | all checks at once |
| `git diff` | shows changes before the commit |
| `git restore --staged .` | undoes `git add`; files do not change |

## What GitHub Actions does

The file `.github/workflows/ci.yml` runs on every push to `main`, on every pull request and once a week.

1. Looks for files with secrets (`.env`, keys) and files larger than 20 MB in the commit.
2. Installs the exact library versions from `package-lock.json` without running their install scripts.
3. Runs the tests, the type check and the build.
4. Checks the libraries for known vulnerabilities.

It only has permission to read the code. Once a week, `.github/dependabot.yml` offers library updates as separate pull requests, and you decide whether to accept them.

## Set up once on GitHub

In the repository: **Settings → Rules → Rulesets → New branch ruleset**. For the `main` branch, turn on:

- **Require a pull request before merging**
- **Require status checks to pass**, with the check `check`
- **Block force pushes**

Turn these on after the first push, because the check appears in the list only after its first run. If the repository is private, rules may require a paid GitHub plan. In that case, simply do not click Merge without a green tick.
