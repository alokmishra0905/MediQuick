# AI-assisted code generation - worked examples

## Example 1: DTO validation
**Prompt:** "Create a C# class `CouponUpsertDto` for a coupon: code 3-30 chars, description optional max 200, discount percent 1-90, expiry date required, isActive. Use DataAnnotations."
**Result (reviewed and kept):** `backend/MediQuick.Core/DTOs/InputDtos.cs` -> `CouponUpsertDto`.
**Human review:** added `[Required]` on the date, changed the percent range after discussing business rules, matched the Angular form validators.

## Example 2: Angular reactive form
**Prompt:** "Angular 17 standalone component with a reactive form: fullName, email, phone (optional, 7-15 digits), password (8+ chars, letter and number) and a confirm-password validator on the group. Show Bootstrap validation messages."
**Result:** `features/customer/auth.components.ts` (`RegisterComponent`).
**Human review:** the first draft used `any` and template-driven forms; we asked again for typed `FormBuilder.nonNullable` and added spec tests (`auth.components.spec.ts`).

## Example 3: SQL
**Prompt:** "T-SQL stored procedure returning daily revenue and order count between two dates, ignoring cancelled orders."
**Result:** `sp_GetSalesSummary` in `database/03_StoredProcedures.sql`.
**Human review:** included the whole last day (`< DATEADD(DAY,1,@ToDate)`), checked the index on `Orders(CreatedAt)`.

## Workflow
1. Write the requirement and acceptance criteria yourself.
2. Generate a small piece. 3. Read it, run it, write/ask for tests.
4. Fix style and naming to match the project. 5. Commit with a message describing *what* and *why*; mention significant AI use in the PR description if your course requires it.
