# Usage Examples

## Basic Comparison

### Example 1: Simple Employee Data

**Left (employees_old.json):**
```json
[
  { "id": 1, "name": "John Doe", "salary": 100000 },
  { "id": 2, "name": "Jane Smith", "salary": 85000 },
  { "id": 3, "name": "Bob Wilson", "salary": 90000 }
]
```

**Right (employees_new.json):**
```json
[
  { "id": 1, "name": "John Doe", "salary": 100050 },
  { "id": 2, "name": "Jane Smith", "salary": 85000 },
  { "id": 4, "name": "Alice Brown", "salary": 75000 }
]
```

**Configuration:**
- Primary Keys: `id`
- Numeric Tolerance Abs: `100`
- Numeric Tolerance %: `1`

**Result:**
- Row 1: UNCHANGED (salary within tolerance)
- Row 2: UNCHANGED
- Row 3: REMOVED (Bob Wilson)
- Row 4: ADDED (Alice Brown)

---

## Field Mapping

### Example 2: Renamed Columns

**Left:**
```json
[
  { "id": 1, "full_name": "John Doe", "dept": "Engineering" }
]
```

**Right:**
```json
[
  { "id": 1, "name": "John Doe", "department": "Engineering" }
]
```

**Configuration:**
- Primary Keys: `id`
- Field Mappings:
  - `full_name` → `name`
  - `dept` → `department`

**Result:**
- Row 1: UNCHANGED (fields properly mapped)

---

## Numeric Tolerance

### Example 3: Price Comparison

**Left:**
```csv
sku,price
PROD-001,29.99
PROD-002,99.00
```

**Right:**
```csv
sku,price
PROD-001,30.00
PROD-002,105.00
```

**Configuration:**
- Primary Keys: `sku`
- Numeric Tolerance Abs: `0.05` (5 cents)
- Numeric Tolerance %: `5` (5%)

**Result:**
- PROD-001: UNCHANGED (diff 0.01 within 0.05)
- PROD-002: MODIFIED (diff 6.00 outside both tolerances)

---

## Array Comparison

### Example 4: Skills/Tags

**Left:**
```json
[
  { "id": 1, "skills": ["JavaScript", "Python", "Go"] }
]
```

**Right:**
```json
[
  { "id": 1, "skills": ["Python", "Go", "JavaScript"] }
]
```

**Configuration:**
- Primary Keys: `id`
- Array As Set: `true`

**Result:**
- Row 1: UNCHANGED (same elements, different order)

**With Array As Set: `false`:**
- Row 1: MODIFIED (order matters)

---

## Ignoring Fields

### Example 5: Skip Timestamps

**Left:**
```json
[
  { "id": 1, "name": "John", "updated_at": "2024-01-01T10:00:00Z" }
]
```

**Right:**
```json
[
  { "id": 1, "name": "John", "updated_at": "2024-01-02T15:30:00Z" }
]
```

**Configuration:**
- Primary Keys: `id`
- Ignore Keys: `updated_at`, `*_at` (with wildcard)

**Result:**
- Row 1: UNCHANGED (timestamp ignored)

---

## Case Insensitive

### Example 6: Text Comparison

**Left:**
```csv
id,status
1,Active
2,PENDING
```

**Right:**
```csv
id,status
1,active
2,pending
```

**Configuration:**
- Primary Keys: `id`
- Case Insensitive: `true`

**Result:**
- Both rows: UNCHANGED

---

## Type Coercion

### Example 7: Mixed Types

**Left (CSV):**
```csv
id,active,count
1,true,42
```

**Right (JSON):**
```json
[
  { "id": "1", "active": "true", "count": "42" }
]
```

**Configuration:**
- Primary Keys: `id`
- Coerce Types: `true`

**Result:**
- Row 1: UNCHANGED ("1" == 1, "true" == true, "42" == 42)

---

## Composite Keys

### Example 8: Multi-Column Identifier

**Left:**
```json
[
  { "first_name": "John", "last_name": "Doe", "age": 30 }
]
```

**Right:**
```json
[
  { "first_name": "John", "last_name": "Doe", "age": 31 }
]
```

**Configuration:**
- Primary Keys: `first_name`, `last_name` (multi-select)

**Result:**
- John Doe: MODIFIED (age changed)

---

## Export Formats

### JSON Export
Full diff result with metadata:
```json
{
  "rows": [...],
  "counts": {
    "added": 1,
    "removed": 1,
    "modified": 2,
    "unchanged": 5
  }
}
```

### CSV Export
Flat table with columns: `_id`, `_kind`, `field_left`, `field_right`, `field_changed`

### HTML Export
Standalone HTML file with inline CSS, ready to share or archive.

---

## Advanced: Nested Objects

**Note:** Nested objects are automatically flattened to dot notation for comparison.

**Left:**
```json
[
  { "id": 1, "user": { "name": "John", "email": "john@example.com" } }
]
```

**Right:**
```json
[
  { "id": 1, "user": { "name": "John", "email": "john.doe@example.com" } }
]
```

**Result:**
Fields expanded as:
- `id`: UNCHANGED
- `user.name`: UNCHANGED
- `user.email`: MODIFIED

---

## Performance Tips

1. **Large Files (10k+ rows):** The table is virtualized automatically
2. **Many Columns:** Use "Ignore Keys" to focus on important fields
3. **Slow Comparisons:** Increase numeric tolerances to reduce false positives
4. **Memory:** Close expanded rows when viewing large datasets
