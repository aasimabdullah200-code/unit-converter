# Workspace Rules — Automatic GitHub Sync

When making code or file changes in this workspace:

1. **Verify first:** Run relevant syntax/logic checks after editing files.
2. **Safety check before committing:** Never stage or commit secrets, tokens, API keys, `.env` files, or credentials. Always respect `.gitignore`.
3. **Auto-commit & push:** Once changes are verified and a git remote `origin` is configured:
   - Run `git status` and review `git diff --stat`.
   - Stage changes with `git add -A`.
   - Commit with a concise, descriptive message (e.g., `git commit -m "Add ECE frequency presets"`).
   - Push with `git push` (or `git push -u origin main` on the first push).
4. **Guardrails:**
   - Never run `git push --force` unless the user explicitly asks.
   - Do not embed tokens or credentials in remote URLs or files.
   - If `git push` fails due to missing remote or authentication (e.g., expired `gh` login), keep the local commit intact and tell the user clearly how to fix it (`gh auth login` or adding the repo URL).
