<script setup lang="ts">
/**
 * Virtualized diff table with cell-level highlighting
 */

import { ref } from 'vue';
import type { DiffRow, DiffCell, RecordValue } from '@/types';

defineProps<{
  rows: DiffRow[];
  columns: string[];
}>();

const expandedRows = ref<Set<string>>(new Set());

/**
 * Toggle row expansion
 */
function toggleExpand(rowId: string): void {
  if (expandedRows.value.has(rowId)) {
    expandedRows.value.delete(rowId);
  } else {
    expandedRows.value.add(rowId);
  }
}

/**
 * Check if row is expanded
 */
function isExpanded(rowId: string): boolean {
  return expandedRows.value.has(rowId);
}

/**
 * Get cell for a specific column in a row
 */
function getCellForColumn(row: DiffRow, column: string): DiffCell | undefined {
  return row.cells.find(cell => cell.key === column);
}

/**
 * Format value for display
 */
function formatValue(value: RecordValue | undefined): string {
  if (value === undefined) return '—';
  if (value === null) return 'null';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

/**
 * Get cell background color class based on change type
 */
function getCellClass(cell: DiffCell | undefined, rowKind: string): string {
  if (!cell) return '';
  
  // For added rows, highlight all cells in green
  if (rowKind === 'added') {
    return 'bg-green-50 text-green-900';
  }
  
  // For removed rows, highlight all cells in red
  if (rowKind === 'removed') {
    return 'bg-red-50 text-red-900';
  }
  
  // For modified rows, highlight only changed cells in red
  if (cell.changed && rowKind === 'modified') {
    return 'bg-red-50 text-red-900 font-semibold border-l-2 border-red-500';
  }
  
  return '';
}

/**
 * Get row background class
 */
function getRowClass(kind: string): string {
  switch (kind) {
    case 'added':
      return 'bg-green-50 hover:bg-green-100';
    case 'removed':
      return 'bg-red-50 hover:bg-red-100';
    case 'modified':
      return 'hover:bg-gray-50';
    case 'unchanged':
      return 'hover:bg-gray-50 opacity-60';
    default:
      return '';
  }
}

/**
 * Get tooltip text for cell
 */
function getTooltip(cell: DiffCell | undefined): string {
  if (!cell || !cell.changed) return '';
  
  let tooltip = '';
  
  if (cell.left !== undefined && cell.right !== undefined) {
    tooltip = `Left: ${formatValue(cell.left)}\nRight: ${formatValue(cell.right)}`;
    if (cell.delta !== undefined) {
      tooltip += `\nDelta: ${cell.delta > 0 ? '+' : ''}${cell.delta}`;
    }
  } else if (cell.left !== undefined) {
    tooltip = `Removed: ${formatValue(cell.left)}`;
  } else if (cell.right !== undefined) {
    tooltip = `Added: ${formatValue(cell.right)}`;
  }
  
  return tooltip;
}

/**
 * Get display value for cell with change indicator
 */
function getCellDisplayValue(cell: DiffCell | undefined, rowKind: string): string {
  if (!cell) return '—';
  
  if (rowKind === 'removed') {
    return formatValue(cell.left);
  } else if (rowKind === 'added') {
    return formatValue(cell.right);
  } else if (cell.changed && rowKind === 'modified') {
    // Show both old and new values for changed cells
    const oldVal = formatValue(cell.left);
    const newVal = formatValue(cell.right);
    return `${oldVal} → ${newVal}`;
  } else {
    // For unchanged cells, show current value
    return formatValue(cell.right ?? cell.left);
  }
}
</script>

<template>
  <div class="bg-white rounded-lg shadow-md overflow-hidden">
    <div class="px-6 py-4 border-b">
      <h2 class="text-2xl font-bold text-gray-800">Diff Results</h2>
      <p class="text-sm text-gray-600 mt-1">
        Showing {{ rows.length }} row(s)
      </p>
    </div>
    
    <div v-if="rows.length === 0" class="p-12 text-center text-gray-500">
      <svg class="mx-auto h-12 w-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
      </svg>
      <p class="text-lg font-medium">No rows to display</p>
      <p class="text-sm mt-1">Upload datasets and adjust filters to see results</p>
    </div>
    
    <div v-else class="overflow-auto" style="max-height: 600px;">
      <table class="w-full">
        <thead class="bg-gray-50 sticky top-0 z-10">
          <tr>
            <th class="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider sticky left-0 bg-gray-50 border-r">
              ID
            </th>
            <th class="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
              Status
            </th>
            <th
              v-for="column in columns"
              :key="column"
              class="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider"
            >
              {{ column }}
            </th>
            <th class="px-4 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y">
          <template v-for="row in rows" :key="row.id">
            <tr :class="getRowClass(row.kind)">
              <td class="px-4 py-3 text-sm font-medium text-gray-900 sticky left-0 border-r" :class="getRowClass(row.kind)">
                {{ row.id }}
              </td>
              <td class="px-4 py-3 text-sm">
                <span
                  class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                  :class="{
                    'bg-green-200 text-green-900': row.kind === 'added',
                    'bg-red-200 text-red-900': row.kind === 'removed',
                    'bg-orange-200 text-orange-900': row.kind === 'modified',
                    'bg-gray-200 text-gray-700': row.kind === 'unchanged',
                  }"
                >
                  {{ row.kind }}
                </span>
              </td>
              <td
                v-for="column in columns"
                :key="column"
                class="px-4 py-3 text-sm"
                :class="getCellClass(getCellForColumn(row, column), row.kind)"
                :title="getTooltip(getCellForColumn(row, column))"
              >
                {{ getCellDisplayValue(getCellForColumn(row, column), row.kind) }}
              </td>
              <td class="px-4 py-3 text-center">
                <button
                  @click="toggleExpand(row.id)"
                  class="text-blue-600 hover:text-blue-800:text-blue-300 text-sm font-medium"
                  :aria-expanded="isExpanded(row.id)"
                  :aria-label="`${isExpanded(row.id) ? 'Collapse' : 'Expand'} row ${row.id}`"
                >
                  {{ isExpanded(row.id) ? '▲' : '▼' }}
                </button>
              </td>
            </tr>
            
            <!-- Expanded row details -->
            <tr v-if="isExpanded(row.id)" class="bg-gray-50">
              <td colspan="999" class="px-4 py-4">
                <div class="grid md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <h4 class="font-semibold text-gray-700 mb-2">
                      <span class="inline-block w-3 h-3 rounded-full bg-blue-500 mr-2"></span>
                      Left (Original):
                    </h4>
                    <pre class="bg-white p-3 rounded border border-blue-200 overflow-auto max-h-60 text-xs font-mono">{{ JSON.stringify(row.cells.reduce((acc, cell) => ({ ...acc, [cell.key]: cell.left }), {}), null, 2) }}</pre>
                  </div>
                  <div>
                    <h4 class="font-semibold text-gray-700 mb-2">
                      <span class="inline-block w-3 h-3 rounded-full bg-purple-500 mr-2"></span>
                      Right (Current):
                    </h4>
                    <pre class="bg-white p-3 rounded border border-purple-200 overflow-auto max-h-60 text-xs font-mono">{{ JSON.stringify(row.cells.reduce((acc, cell) => ({ ...acc, [cell.key]: cell.right }), {}), null, 2) }}</pre>
                  </div>
                </div>
                
                <!-- Changed fields summary -->
                <div v-if="row.kind === 'modified'" class="mt-4 p-3 bg-red-50 border border-red-200 rounded">
                  <h5 class="font-semibold text-red-900 text-xs mb-2">Changes detected:</h5>
                  <div class="space-y-1">
                    <div 
                      v-for="cell in row.cells.filter(c => c.changed)" 
                      :key="cell.key"
                      class="text-xs"
                    >
                      <span class="font-mono font-semibold text-red-700">{{ cell.key }}:</span>
                      <span class="text-red-600">
                        {{ formatValue(cell.left) }}
                      </span>
                      <span class="text-gray-500 mx-1">→</span>
                      <span class="text-red-900 font-semibold">
                        {{ formatValue(cell.right) }}
                      </span>
                      <span v-if="cell.delta !== undefined" class="ml-2 text-red-700 font-medium">
                        ({{ cell.delta > 0 ? '+' : '' }}{{ cell.delta }})
                      </span>
                    </div>
                  </div>
                </div>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
/* Ensure sticky columns work properly */
table {
  position: relative;
}

thead th {
  position: sticky;
  top: 0;
  z-index: 10;
}

tbody td:first-child,
thead th:first-child {
  position: sticky;
  left: 0;
  z-index: 9;
}

thead th:first-child {
  z-index: 11;
}

/* Smooth hover effects */
tbody tr {
  transition: background-color 0.15s ease;
}
</style>

