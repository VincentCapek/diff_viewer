# Setup Instructions

## Prerequisites

- Node.js 18+ or 20+
- npm, pnpm, or yarn

## Installation Steps

1. **Install dependencies:**

```bash
npm install
# or
pnpm install
```

This will install:
- Vue 3
- Vite
- TypeScript
- Tailwind CSS
- PapaParse (CSV parsing)
- fast-deep-equal (object comparison)
- vue-virtual-scroller (virtualization)

2. **Run development server:**

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

3. **Build for production:**

```bash
npm run build
```

## Expected Linter Warnings

Before running `npm install`, you will see TypeScript errors for missing modules:
- `papaparse`
- `fast-deep-equal`
- `vue-virtual-scroller`

These will be resolved after installing dependencies.

## Features to Test

1. **Upload JSON/CSV files** or click sample data buttons
2. **Configure primary keys** - Select one or more columns that uniquely identify rows
3. **Set up field mappings** - Map renamed fields (e.g., `full_name` → `name`)
4. **Adjust tolerances** - Set numeric comparison thresholds
5. **Filter results** - View added/removed/modified/unchanged rows
6. **Export** - Download as JSON, CSV, or HTML

## Sample Data

Two sample datasets are built-in:
1. **Employees** - Demonstrates field mapping and numeric tolerance
2. **Products** - Shows price changes and inventory updates

## Troubleshooting

**Port already in use:**
```bash
npm run dev -- --port 3000
```

**Module not found errors:**
Make sure to run `npm install` first.

**Dark mode:**
The app automatically detects your system preference. No toggle needed.

## File Structure

```
src/
├── components/       # Vue components
├── composables/      # Reusable logic
├── utils/           # Utility functions
├── types.ts         # TypeScript definitions
├── App.vue          # Main app
├── main.ts          # Entry point
└── style.css        # Tailwind + custom styles
```

