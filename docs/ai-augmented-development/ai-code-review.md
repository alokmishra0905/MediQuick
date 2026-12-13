# AI code review workflow

```
Developer -> self-review -> AI pre-review -> push PR -> CI -> human review -> merge
```
1. **Self-review** your diff (`git diff --staged`).
2. **AI pre-review** (Copilot Chat or any assistant). Paste the diff only (no secrets):
   > Review this diff for bugs, security problems (OWASP), missing validation, missing tests and naming issues. Return a table: file, line, severity (High/Med/Low), problem, suggested fix.
3. **Triage:** accept what is correct, reject what is wrong or out of scope. Record decisions in the PR description.
4. **CI** must be green (build, tests).
5. **Human review** (checklist in `docs/agile-scrum.md`). Humans own the decision; AI findings are suggestions, not approvals.
6. Optionally enable **Copilot pull-request summaries** and use them as a starting point for the description.

## Example finding and decision
| Finding by AI | Decision |
|---------------|----------|
| "`GetFile` does not check that the prescription belongs to the user." | Already handled in `PrescriptionService.FindAuthorised` - added a comment. |
| "Use `string.Contains` ignoring case." | Rejected: SQL Server collation is already case-insensitive; in-memory tests use the exact casing. |
| "Return 404 instead of 403 for other users' orders." | Accepted (prevents enumeration) - implemented in `OrderService.GetAsync`. |
