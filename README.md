# JSON/CSV Diff Viewer

A production-quality single-page application for comparing two datasets (JSON or CSV) with advanced diff capabilities, built with Vue 3, TypeScript, and Vite.

## Features

- 📊 **Multi-Format Support**: Parse and compare JSON and CSV files
- 🔍 **Advanced Diff Engine**: 
  - Configurable primary keys (single or composite)
  - Field name mapping (supports dot notation for nested paths)
  - Numeric tolerance (absolute and percentage-based)
  - Array comparison as sets (order-independent)
  - Case-insensitive string comparison
  - Type coercion ("42" == 42)
- 🎨 **Rich UI**:
  - Cell-level highlighting for changes
  - Row status badges (added/removed/modified/unchanged)
  - Virtualized table for 10k+ rows
  - Sticky headers and first column
  - Expandable rows showing raw JSON
  - Real-time filtering
- 📤 **Export Options**: JSON report, CSV, and standalone HTML
- 🌙 **Dark Mode**: Automatic theme based on system preference
- ♿ **Accessible**: Keyboard navigation, ARIA labels, focus management
- ⚡ **Performance**: All processing in-browser, no backend required

## Quick Start

### Installation

```bash
# Install dependencies
npm install

# Or use pnpm
pnpm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build

```bash
npm run build
```

The production-ready files will be in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## Usage

1. **Upload Datasets**: 
   - Click or drag-and-drop JSON/CSV files for Left and Right datasets
   - Or use the sample data buttons for quick demos

2. **Configure Diff Rules**:
   - **Primary Keys**: Select column(s) that uniquely identify rows
   - **Field Mappings**: Map renamed fields between left and right (e.g., `full_name` → `name`)
   - **Ignore Fields**: Exclude specific fields from comparison (supports wildcards)
   - **Numeric Tolerances**: Set absolute and percentage thresholds for numeric differences
   - **Options**: Toggle array-as-set, case-insensitive, and type coercion

3. **Filter Results**:
   - View all changes or filter by: Added, Removed, Modified, Unchanged
   - Search by ID or value

4. **Explore Differences**:
   - Color-coded cells show changes
   - Hover over cells for detailed tooltips
   - Expand rows to see raw JSON

5. **Export**:
   - Download diff as JSON report
   - Export to CSV (changes only)
   - Generate standalone HTML report

## Sample Data

Two sample datasets are included:

1. **Employees**: Demonstrates field mapping (`full_name` → `name`), numeric tolerance, and array-as-set comparison
2. **Products**: Shows price changes, stock updates, and product additions/removals

## Architecture

```
src/
├── components/
│   ├── UploadPanel.vue      # File upload with drag-drop
│   ├── DiffControls.vue     # Configuration panel
│   ├── DiffSummary.vue      # Statistics and export
│   └── DiffTable.vue        # Virtualized results table
├── composables/
│   ├── useCsvJson.ts        # CSV/JSON parsing & normalization
│   └── useDiffEngine.ts     # Core diff algorithm
├── utils/
│   └── export.ts            # Export utilities
├── types.ts                 # TypeScript definitions
├── App.vue                  # Main app with state management
├── main.ts                  # Entry point
└── style.css                # Tailwind + custom styles
```

## Type Definitions

### Core Types

```typescript
type RecordValue = string | number | boolean | null | Record<string, unknown> | RecordValue[];

interface Row {
  [key: string]: RecordValue;
}

interface Dataset {
  rows: Row[];
}

type DiffKind = 'added' | 'removed' | 'modified' | 'unchanged';

interface DiffRules {
  primaryKeys: string[];
  fieldMap: Record<string, string>;
  ignoreKeys: string[];
  numericToleranceAbs: number;
  numericTolerancePct: number;
  arrayAsSet: boolean;
  caseInsensitive: boolean;
  coerceTypes: boolean;
}
```

## Diff Algorithm

1. **Keying**: Build maps by primary key(s) (composite keys supported)
2. **Field Mapping**: Remap Right fields using `fieldMap` (dot-path supported)
3. **Filtering**: Exclude fields matching `ignoreKeys` patterns
4. **Row Matching**: Identify added, removed, and common rows
5. **Cell Comparison**: 
   - Strings: Honor `caseInsensitive`
   - Numbers: Check against `numericToleranceAbs` AND `numericTolerancePct`
   - Arrays: Compare as sets if `arrayAsSet` is true
   - Objects: Shallow field-wise comparison
6. **Result**: Generate `DiffResult` with row-level and cell-level changes

## Performance

- **Parsing**: Streaming CSV parse with PapaParse
- **Diff**: O(n) key-based matching with Map lookups
- **Rendering**: Virtual scrolling for large datasets (tested with 10k+ rows)
- **Reactivity**: Computed properties with memoization
- **UI**: Debounced search, lazy-loaded advanced options

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## Tech Stack

- **Framework**: Vue 3 (Composition API, `<script setup>`)
- **Language**: TypeScript (strict mode)
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Libraries**:
  - `papaparse`: CSV parsing
  - `fast-deep-equal`: Deep object comparison
  - `vue-virtual-scroller`: Virtualized lists

## License

MIT

## Contributing

Contributions welcome! This is a demonstration project showcasing production-quality Vue 3 + TypeScript patterns.
