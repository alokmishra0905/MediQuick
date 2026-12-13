# Agile and Scrum (Module 22)

## Methodology
The team works in **2-week Scrum sprints**. Roles: Product Owner (decides priorities), Scrum Master (removes blockers), Development Team (3-5 students).
Ceremonies: Sprint Planning (2 h) - Daily Stand-up (15 min: yesterday / today / blockers) - Sprint Review (demo) - Retrospective (what to start / stop / continue).
Artefacts: Product Backlog (GitHub Project board), Sprint Backlog, Increment (a working version on `develop`).
**Definition of Done:** code reviewed, builds, tests pass, no new warnings, acceptance criteria met, docs updated, merged to `develop`.

## Product backlog (priority order)
| ID | User story | Points | Sprint |
|----|-----------|--------|--------|
| US-1 | As a customer I want to register and log in so that my orders are linked to me. | 5 | 1 |
| US-2 | As a customer I want to browse and search medicines so that I can find what I need. | 5 | 1 |
| US-3 | As a customer I want a shopping cart that respects stock so that I never order unavailable items. | 5 | 2 |
| US-4 | As a customer I want to upload a prescription so that I can buy prescription medicines. | 8 | 2 |
| US-5 | As a pharmacist I want to approve or reject prescriptions so that only valid ones are used. | 5 | 2 |
| US-6 | As a customer I want to place and track orders so that I know when they arrive. | 8 | 3 |
| US-7 | As a customer I want to cancel an order before processing so that I can change my mind. | 3 | 3 |
| US-8 | As an admin I want to manage medicines, categories and stock so that the catalogue is correct. | 8 | 3 |
| US-9 | As an admin I want a dashboard with sales and low-stock alerts so that I can run the pharmacy. | 5 | 4 |
| US-10 | As a customer I want coupons and loyalty points so that I save money. | 5 | 4 |
| US-11 | As a customer I want email/in-app notifications so that I know what is happening. | 5 | 4 |
| US-12 | As a developer I want CI and Docker so that anyone can build and run the project. | 5 | 5 |

### Example acceptance criteria (US-3)
* Given a medicine with 3 in stock, when I add 4, then I see "Only 3 unit(s) ... are in stock" and the cart does not change.
* Given items in my cart, when I change a quantity, then subtotal and total update.

## Sample sprint plan - Sprint 2 (goal: "A customer can add medicines to a cart and upload a prescription")
| Task | Owner | Est. (h) | Status |
|------|-------|----------|--------|
| Create `CartItem` entity + EF configuration | Dev A | 2 | Done |
| `CartService` with stock validation + unit tests | Dev A | 5 | Done |
| Cart page (Angular) with quantity controls | Dev B | 6 | In progress |
| Prescription upload endpoint with file validation | Dev C | 6 | In progress |
| Upload form with client-side validation | Dev B | 4 | To do |
| Pharmacist queue page | Dev C | 5 | To do |
| Review backlog, update README | SM | 1 | To do |

## GitHub issue workflow
1. Create an issue from a template (*User story* or *Bug report*), add labels (`user-story`, `bug`, `sprint-2`) and a milestone (the sprint).
2. Add it to the Project board: **Backlog -> Sprint To do -> In progress -> In review -> Done**.
3. Create a branch named after the issue: `feature/12-cart-stock-validation`.
4. Open a PR that says `Closes #12`; the card moves to *In review* automatically.
5. After merge the issue closes and moves to *Done*.

## Code review guidelines
**Author:** keep PRs small (< 400 lines), self-review the diff first, explain *why* in the description.
**Reviewer** checklist:
- [ ] Does it meet the acceptance criteria? Any missing edge cases (empty list, 0 stock, expired item)?
- [ ] Is every new endpoint protected with the right role, and does it check that data belongs to the user?
- [ ] Is user input validated (DTO attributes, form validators)?
- [ ] Are errors handled and logged without leaking details? No secrets in code?
- [ ] Are names clear, methods short, duplicated code removed?
- [ ] Tests added for new logic?
Be kind and specific ("Consider X because Y"), separate *must-fix* from *nice-to-have*, respond within one working day.
