# AI-assisted debugging - examples

## How to ask
Provide: what you did, expected vs actual result, the **exact error message and stack trace**, and the relevant code (no secrets).

## Example 1: EF Core "multiple cascade paths"
**Error:** `Introducing FOREIGN KEY constraint ... may cause cycles or multiple cascade paths.`
**Prompt:** "SQL Server rejects my EF migration with this error: <message>. Entities: Order, OrderItem, Medicine, User. How do I fix it without losing order history?"
**Answer used:** set `OnDelete(DeleteBehavior.Restrict)` for relations that would create a second cascade path - see `AppDbContext.OnModelCreating`.

## Example 2: Angular `NG0303 / Can't bind to 'formGroup'`
**Prompt:** "Angular 17 standalone component: 'Can't bind to formGroup since it isn't a known property of form'. Component code: ..."
**Answer:** import `ReactiveFormsModule` in the component's `imports` array.

## Example 3: 401 after login
**Prompt:** "The API returns 401 although the Authorization header is present. Program.cs JWT setup: ... Token created in JwtTokenService: ..."
**Checklist the AI suggested (all worth checking):** same `Issuer`/`Audience` in creation and validation - same key (length >= 32) - token not expired / clock skew - `UseAuthentication()` before `UseAuthorization()` - header format `Bearer <token>`.

## Habits
* Reproduce the bug in a unit test first; keep that test.
* Ask the AI to explain *why* the fix works, then confirm in the official docs.
* Use the debugger (breakpoints, watch) to verify the AI's theory instead of trusting it.
