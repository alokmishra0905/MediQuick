# Prompt engineering examples

## A good prompt has: role - context - task - constraints - output format
**Weak:** "make cart code"

**Strong:**
> You are a senior ASP.NET Core 8 developer. In my project (Core / Infrastructure / API layers, repository + service pattern, EF Core, DTOs as records) add `UpdateQuantityAsync(userId, medicineId, quantity)` to `CartService`. Rules: quantity 1-50, must not exceed `Medicine.StockQuantity`, throw `BusinessRuleException` with a friendly message, throw `NotFoundException` if the item is not in the user's cart. Return the updated `CartDto`. Use async/await and no new packages. Show only the method and one xUnit test.

## Techniques
| Technique | Example |
|-----------|---------|
| **Give examples** (few-shot) | "Our error messages look like: `Only 3 unit(s) of X are in stock.` Write similar ones for expired medicines." |
| **Ask for steps first** | "First list the edge cases for cancelling an order, then write the code." |
| **Constrain the output** | "Return a table with columns Risk, Example, Fix." |
| **Iterate** | "Now make it testable by injecting `TimeProvider`." |
| **Ask for alternatives** | "Give two ways to prevent overselling and the trade-offs." (Serializable transaction vs. optimistic concurrency token) |
| **Role + audience** | "Explain JWT to a first-year student with an analogy." |

## Prompt templates for this course
* *Explain:* "Explain this code line by line, then list 3 questions I should be able to answer: ```<code>```"
* *Test:* "Write xUnit tests with Moq for `<method>`. Cover happy path, validation error and not-found. Use Arrange-Act-Assert."
* *Refactor:* "Refactor to remove duplication but keep behaviour. Explain each change."
* *Security:* "Review this controller for OWASP Top 10 issues and list findings by severity."
* *Docs:* "Write a README section that explains how to run these Docker Compose services."

## Anti-patterns
Pasting the whole repository - asking for "the complete app" in one prompt - accepting code you cannot explain - including secrets or real personal data.
