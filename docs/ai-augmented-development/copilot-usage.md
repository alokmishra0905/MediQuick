# GitHub Copilot usage examples

## 1. Inline completion from a comment
Type the comment, press Enter, accept with `Tab` after reading it:
```csharp
// Return only medicines that are active, not expired and in stock, ordered by name
var query = _uow.Medicines.QueryNoTracking()
    .Where(m => m.IsActive && m.ExpiryDate > today && m.StockQuantity > 0)
    .OrderBy(m => m.Name);
```
Review: is `today` defined? Is the query executed once? Does it match the business rule?

## 2. Copilot Chat commands (VS Code / Visual Studio)
| Command | Example prompt | Result in this project |
|---------|----------------|------------------------|
| `/explain` | *Explain how `OrderService.PlaceAsync` uses the transaction* | Summary of the Serializable transaction and rollback |
| `/tests` | *Create xUnit tests for `DiscountCalculator`* | Starting point for `DiscountTests.cs` (we added edge cases by hand) |
| `/fix` | select a failing line -> `/fix` | Suggested null-check or type fix |
| `/doc` | on `PrescriptionService.UploadAsync` | XML doc comment draft |
| `@workspace` | *Where is stock restored when an order is cancelled?* | Points to `OrderService.CancelAsync` |

## 3. Using context well
Open the related files in tabs (e.g. `Medicine.cs`, `MedicineUpsertDto.cs`) before asking for a mapper or validator; mention file names with `#file:`. Add a `.github/copilot-instructions.md` with team rules:
```text
- Use async/await and pass CancellationToken where available.
- Controllers stay thin: no EF Core code, call services.
- Never concatenate SQL strings; use LINQ or parameters.
- Angular: standalone components, reactive forms, no `any`.
```

## 4. What to double-check in Copilot suggestions
* Hard-coded secrets or URLs - move to configuration.
* Missing `[Authorize]` or ownership checks.
* `async void`, un-awaited tasks, missing `using`/`await using`.
* Outdated Angular syntax (NgModules instead of standalone components) - ask for "Angular 17 standalone".
