/**
 * Export utilities for diff results
 */

import type { DiffResult, DiffCell, RecordValue } from '@/types';

/**
 * Export diff result as JSON file
 */
export function exportJSON(diffResult: DiffResult, filename = 'diff-report.json'): void {
  const json = JSON.stringify(diffResult, null, 2);
  downloadFile(json, filename, 'application/json');
}

/**
 * Export diff result as CSV file (modified rows only)
 */
export function exportCSV(diffResult: DiffResult, filename = 'diff-report.csv'): void {
  // Get all unique columns
  const columnSet = new Set<string>();
  for (const row of diffResult.rows) {
    for (const cell of row.cells) {
      columnSet.add(cell.key);
    }
  }
  const columns = Array.from(columnSet).sort();
  
  // Build CSV header
  const headers = ['_id', '_kind', ...columns.flatMap(col => [`${col}_left`, `${col}_right`, `${col}_changed`])];
  const rows: string[][] = [headers];
  
  // Build CSV rows
  for (const diffRow of diffResult.rows) {
    if (diffRow.kind === 'unchanged') continue; // Skip unchanged rows
    
    const csvRow: string[] = [
      escapeCSV(diffRow.id),
      diffRow.kind
    ];
    
    // Create a map of cells for quick lookup
    const cellMap = new Map<string, DiffCell>();
    for (const cell of diffRow.cells) {
      cellMap.set(cell.key, cell);
    }
    
    // Add cell values
    for (const col of columns) {
      const cell = cellMap.get(col);
      if (cell) {
        csvRow.push(
          escapeCSV(formatValue(cell.left)),
          escapeCSV(formatValue(cell.right)),
          cell.changed ? 'true' : 'false'
        );
      } else {
        csvRow.push('', '', 'false');
      }
    }
    
    rows.push(csvRow);
  }
  
  const csv = rows.map(row => row.join(',')).join('\n');
  downloadFile(csv, filename, 'text/csv');
}

/**
 * Export diff result as HTML snippet
 */
export function exportHTML(diffResult: DiffResult, filename = 'diff-report.html'): void {
  const columns = extractUniqueColumns(diffResult);
  
  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Diff Report</title>
  <style>
    body {
      font-family: system-ui, -apple-system, sans-serif;
      margin: 20px;
      background: #f5f5f5;
    }
    .summary {
      background: white;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .summary h2 {
      margin-top: 0;
    }
    .stats {
      display: flex;
      gap: 20px;
      flex-wrap: wrap;
    }
    .stat {
      padding: 10px 20px;
      border-radius: 4px;
      font-weight: bold;
    }
    .stat-added { background: #d4edda; color: #155724; }
    .stat-removed { background: #f8d7da; color: #721c24; }
    .stat-modified { background: #fff3cd; color: #856404; }
    .stat-unchanged { background: #d1ecf1; color: #0c5460; }
    table {
      width: 100%;
      border-collapse: collapse;
      background: white;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    th, td {
      padding: 10px;
      text-align: left;
      border: 1px solid #ddd;
    }
    th {
      background: #f8f9fa;
      font-weight: 600;
      position: sticky;
      top: 0;
    }
    tr.added { background-color: #d4edda; }
    tr.removed { background-color: #f8d7da; }
    tr.modified { background-color: #fff3cd; }
    td.changed {
      font-weight: bold;
      background-color: rgba(255, 193, 7, 0.3);
    }
    .cell-diff {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 0.9em;
    }
    .value-left::before { content: "← "; color: #999; }
    .value-right::before { content: "→ "; color: #999; }
    .delta { color: #666; font-style: italic; }
  </style>
</head>
<body>
  <div class="summary">
    <h2>Diff Report</h2>
    <div class="stats">
      <div class="stat stat-added">Added: ${diffResult.counts.added}</div>
      <div class="stat stat-removed">Removed: ${diffResult.counts.removed}</div>
      <div class="stat stat-modified">Modified: ${diffResult.counts.modified}</div>
      <div class="stat stat-unchanged">Unchanged: ${diffResult.counts.unchanged}</div>
    </div>
  </div>
  
  <table>
    <thead>
      <tr>
        <th>ID</th>
        <th>Kind</th>
        ${columns.map(col => `<th>${escapeHTML(col)}</th>`).join('')}
      </tr>
    </thead>
    <tbody>
`;
  
  for (const row of diffResult.rows) {
    if (row.kind === 'unchanged') continue; // Skip unchanged
    
    html += `      <tr class="${row.kind}">
        <td>${escapeHTML(row.id)}</td>
        <td>${row.kind}</td>
`;
    
    const cellMap = new Map<string, DiffCell>();
    for (const cell of row.cells) {
      cellMap.set(cell.key, cell);
    }
    
    for (const col of columns) {
      const cell = cellMap.get(col);
      if (cell) {
        const changedClass = cell.changed ? ' class="changed"' : '';
        html += `        <td${changedClass}>`;
        
        if (cell.changed && cell.left !== undefined && cell.right !== undefined) {
          html += `<div class="cell-diff">
            <span class="value-left">${escapeHTML(formatValue(cell.left))}</span>
            <span class="value-right">${escapeHTML(formatValue(cell.right))}</span>`;
          if (cell.delta !== undefined) {
            html += `<span class="delta">Δ ${cell.delta > 0 ? '+' : ''}${cell.delta}</span>`;
          }
          html += `</div>`;
        } else if (cell.left !== undefined) {
          html += escapeHTML(formatValue(cell.left));
        } else if (cell.right !== undefined) {
          html += escapeHTML(formatValue(cell.right));
        }
        
        html += `</td>\n`;
      } else {
        html += `        <td></td>\n`;
      }
    }
    
    html += `      </tr>\n`;
  }
  
  html += `    </tbody>
  </table>
</body>
</html>`;
  
  downloadFile(html, filename, 'text/html');
}

/**
 * Extract unique columns from diff result
 */
function extractUniqueColumns(diffResult: DiffResult): string[] {
  const columnSet = new Set<string>();
  for (const row of diffResult.rows) {
    for (const cell of row.cells) {
      columnSet.add(cell.key);
    }
  }
  return Array.from(columnSet).sort();
}

/**
 * Format a value for display
 */
function formatValue(value: RecordValue | undefined): string {
  if (value === undefined) return '';
  if (value === null) return 'null';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

/**
 * Escape CSV value
 */
function escapeCSV(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Escape HTML
 */
function escapeHTML(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Trigger browser download
 */
function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

