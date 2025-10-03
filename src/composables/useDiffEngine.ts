/**
 * Core diff engine for comparing datasets
 */

import deepEqual from 'fast-deep-equal';
import type { 
  Dataset, 
  Row, 
  RecordValue, 
  DiffRules, 
  DiffResult, 
  DiffRow, 
  DiffCell,
  DiffKind 
} from '@/types';
import { getValueAtPath, flattenObject } from './useCsvJson';

/**
 * Main diff computation function
 * @param left - Left dataset
 * @param right - Right dataset
 * @param rules - Diff configuration rules
 * @returns Complete diff result with counts
 */
export function computeDiff(
  left: Dataset, 
  right: Dataset, 
  rules: DiffRules
): DiffResult {
  // Step 1: Build key maps for both sides
  const leftMap = buildKeyMap(left, rules.primaryKeys);
  
  // Step 2: Apply field mapping to right dataset
  const mappedRight = applyFieldMapping(right, rules.fieldMap);
  const mappedRightMap = buildKeyMap(mappedRight, rules.primaryKeys);
  
  // Step 3: Determine added, removed, and potential modified rows
  const leftKeys = new Set(leftMap.keys());
  const rightKeys = new Set(mappedRightMap.keys());
  
  const addedKeys = Array.from(rightKeys).filter(k => !leftKeys.has(k));
  const removedKeys = Array.from(leftKeys).filter(k => !rightKeys.has(k));
  const commonKeys = Array.from(leftKeys).filter(k => rightKeys.has(k));
  
  const rows: DiffRow[] = [];
  const counts = {
    added: 0,
    removed: 0,
    modified: 0,
    unchanged: 0
  };
  
  // Step 4: Process removed rows
  for (const key of removedKeys) {
    const leftRow = leftMap.get(key)!;
    const diffRow = createRemovedRow(key, leftRow, rules);
    rows.push(diffRow);
    counts.removed++;
  }
  
  // Step 5: Process added rows
  for (const key of addedKeys) {
    const rightRow = mappedRightMap.get(key)!;
    const diffRow = createAddedRow(key, rightRow, rules);
    rows.push(diffRow);
    counts.added++;
  }
  
  // Step 6: Process common rows (check for modifications)
  for (const key of commonKeys) {
    const leftRow = leftMap.get(key)!;
    const rightRow = mappedRightMap.get(key)!;
    
    const diffRow = compareRows(key, leftRow, rightRow, rules);
    rows.push(diffRow);
    
    if (diffRow.kind === 'modified') {
      counts.modified++;
    } else {
      counts.unchanged++;
    }
  }
  
  return { rows, counts };
}

/**
 * Build a map of rows keyed by primary key(s)
 */
function buildKeyMap(dataset: Dataset, primaryKeys: string[]): Map<string, Row> {
  const map = new Map<string, Row>();
  
  if (primaryKeys.length === 0) {
    // No primary key specified - use row index
    dataset.rows.forEach((row, index) => {
      map.set(`row_${index}`, row);
    });
    return map;
  }
  
  for (const row of dataset.rows) {
    const keyParts: string[] = [];
    
    for (const keyField of primaryKeys) {
      const value = getValueAtPath(row, keyField);
      keyParts.push(String(value ?? ''));
    }
    
    const compositeKey = keyParts.join('||');
    map.set(compositeKey, row);
  }
  
  return map;
}

/**
 * Apply field mapping to dataset
 */
function applyFieldMapping(dataset: Dataset, fieldMap: Record<string, string>): Dataset {
  if (Object.keys(fieldMap).length === 0) {
    return dataset;
  }
  
  const mappedRows = dataset.rows.map(row => {
    const mapped: Row = {};
    
    for (const [key, value] of Object.entries(row)) {
      // If there's a mapping for this key, use the mapped name
      const targetKey = findMappingTarget(key, fieldMap);
      mapped[targetKey] = value;
    }
    
    return mapped;
  });
  
  return { rows: mappedRows };
}

/**
 * Find mapping target for a key (handles reverse mapping)
 */
function findMappingTarget(key: string, fieldMap: Record<string, string>): string {
  // Check if this key is being mapped TO something
  for (const [source, target] of Object.entries(fieldMap)) {
    if (key === source) {
      return target;
    }
  }
  return key;
}

/**
 * Check if a key should be ignored
 */
function shouldIgnoreKey(key: string, ignoreKeys: string[]): boolean {
  for (const pattern of ignoreKeys) {
    // Convert wildcard to regex
    const regexPattern = pattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&') // Escape regex chars
      .replace(/\*/g, '.*') // Convert * to .*
      .replace(/\?/g, '.'); // Convert ? to .
    
    const regex = new RegExp(`^${regexPattern}$`);
    if (regex.test(key)) {
      return true;
    }
  }
  return false;
}

/**
 * Get all unique keys from both rows, excluding ignored keys
 */
function getAllKeys(leftRow: Row, rightRow: Row, ignoreKeys: string[]): string[] {
  const leftFlat = flattenObject(leftRow);
  const rightFlat = flattenObject(rightRow);
  
  const allKeys = new Set([
    ...Object.keys(leftFlat),
    ...Object.keys(rightFlat)
  ]);
  
  return Array.from(allKeys)
    .filter(key => !shouldIgnoreKey(key, ignoreKeys))
    .sort();
}

/**
 * Compare two values according to rules
 */
function compareValues(
  left: RecordValue | undefined,
  right: RecordValue | undefined,
  rules: DiffRules
): { equal: boolean; delta?: number } {
  // Handle undefined/null
  if (left === undefined && right === undefined) return { equal: true };
  if (left === undefined || right === undefined) return { equal: false };
  if (left === null && right === null) return { equal: true };
  if (left === null || right === null) return { equal: false };
  
  // Type coercion
  let leftVal: RecordValue | null = left;
  let rightVal: RecordValue | null = right;
  
  if (rules.coerceTypes) {
    leftVal = coerceValue(left);
    rightVal = coerceValue(right);
  }
  
  // String comparison
  if (typeof leftVal === 'string' && typeof rightVal === 'string') {
    const leftStr = rules.caseInsensitive ? leftVal.toLowerCase() : leftVal;
    const rightStr = rules.caseInsensitive ? rightVal.toLowerCase() : rightVal;
    return { equal: leftStr === rightStr };
  }
  
  // Numeric comparison with tolerance
  if (typeof leftVal === 'number' && typeof rightVal === 'number') {
    const delta = Math.abs(rightVal - leftVal);
    const pctDelta = leftVal !== 0 ? delta / Math.abs(leftVal) : delta;
    
    const withinAbsTolerance = delta <= rules.numericToleranceAbs;
    const withinPctTolerance = pctDelta <= rules.numericTolerancePct;
    
    return { 
      equal: withinAbsTolerance || withinPctTolerance,
      delta: rightVal - leftVal
    };
  }
  
  // Array comparison
  if (Array.isArray(leftVal) && Array.isArray(rightVal)) {
    if (rules.arrayAsSet) {
      return { equal: arraysEqualAsSet(leftVal, rightVal) };
    } else {
      return { equal: deepEqual(leftVal, rightVal) };
    }
  }
  
  // Object comparison (deep)
  if (typeof leftVal === 'object' && typeof rightVal === 'object') {
    return { equal: deepEqual(leftVal, rightVal) };
  }
  
  // Default comparison
  return { equal: leftVal === rightVal };
}

/**
 * Coerce value for type-insensitive comparison
 */
function coerceValue(value: RecordValue): RecordValue | null {
  if (typeof value === 'string') {
    // Try number
    const num = Number(value);
    if (!isNaN(num) && value.trim() !== '') {
      return num;
    }
    
    // Try boolean
    const lower = value.toLowerCase();
    if (lower === 'true') return true;
    if (lower === 'false') return false;
    if (lower === 'null') return null;
  }
  
  return value;
}

/**
 * Compare two arrays as sets (order-independent)
 */
function arraysEqualAsSet(left: RecordValue[], right: RecordValue[]): boolean {
  if (left.length !== right.length) return false;
  
  // Create frequency maps
  const leftMap = new Map<string, number>();
  const rightMap = new Map<string, number>();
  
  for (const item of left) {
    const key = JSON.stringify(item);
    leftMap.set(key, (leftMap.get(key) || 0) + 1);
  }
  
  for (const item of right) {
    const key = JSON.stringify(item);
    rightMap.set(key, (rightMap.get(key) || 0) + 1);
  }
  
  if (leftMap.size !== rightMap.size) return false;
  
  for (const [key, count] of leftMap) {
    if (rightMap.get(key) !== count) return false;
  }
  
  return true;
}

/**
 * Compare two rows and create a diff row
 */
function compareRows(
  id: string,
  leftRow: Row,
  rightRow: Row,
  rules: DiffRules
): DiffRow {
  const keys = getAllKeys(leftRow, rightRow, rules.ignoreKeys);
  const cells: DiffCell[] = [];
  let hasChanges = false;
  
  const leftFlat = flattenObject(leftRow);
  const rightFlat = flattenObject(rightRow);
  
  for (const key of keys) {
    const leftVal = leftFlat[key];
    const rightVal = rightFlat[key];
    
    const { equal, delta } = compareValues(leftVal, rightVal, rules);
    
    if (!equal) {
      hasChanges = true;
    }
    
    cells.push({
      key,
      left: leftVal,
      right: rightVal,
      changed: !equal,
      delta
    });
  }
  
  return {
    id,
    kind: hasChanges ? 'modified' : 'unchanged',
    cells
  };
}

/**
 * Create a diff row for a removed row
 */
function createRemovedRow(id: string, leftRow: Row, rules: DiffRules): DiffRow {
  const leftFlat = flattenObject(leftRow);
  const keys = Object.keys(leftFlat)
    .filter(key => !shouldIgnoreKey(key, rules.ignoreKeys))
    .sort();
  
  const cells: DiffCell[] = keys.map(key => ({
    key,
    left: leftFlat[key],
    right: undefined,
    changed: true
  }));
  
  return {
    id,
    kind: 'removed',
    cells
  };
}

/**
 * Create a diff row for an added row
 */
function createAddedRow(id: string, rightRow: Row, rules: DiffRules): DiffRow {
  const rightFlat = flattenObject(rightRow);
  const keys = Object.keys(rightFlat)
    .filter(key => !shouldIgnoreKey(key, rules.ignoreKeys))
    .sort();
  
  const cells: DiffCell[] = keys.map(key => ({
    key,
    left: undefined,
    right: rightFlat[key],
    changed: true
  }));
  
  return {
    id,
    kind: 'added',
    cells
  };
}

/**
 * Get all unique column names from diff result
 */
export function extractColumns(diffResult: DiffResult): string[] {
  const columnSet = new Set<string>();
  
  for (const row of diffResult.rows) {
    for (const cell of row.cells) {
      columnSet.add(cell.key);
    }
  }
  
  return Array.from(columnSet).sort();
}

/**
 * Filter diff rows by kind and search text
 */
export function filterDiffRows(
  rows: DiffRow[],
  kindFilter: DiffKind | 'all',
  searchText: string
): DiffRow[] {
  let filtered = rows;
  
  // Filter by kind
  if (kindFilter !== 'all') {
    filtered = filtered.filter(row => row.kind === kindFilter);
  }
  
  // Filter by search text
  if (searchText.trim()) {
    const search = searchText.toLowerCase();
    filtered = filtered.filter(row => {
      // Search in ID
      if (row.id.toLowerCase().includes(search)) {
        return true;
      }
      
      // Search in cell values
      return row.cells.some(cell => {
        const leftStr = String(cell.left ?? '').toLowerCase();
        const rightStr = String(cell.right ?? '').toLowerCase();
        return leftStr.includes(search) || rightStr.includes(search);
      });
    });
  }
  
  return filtered;
}

/**
 * Composable hook for diff operations
 */
export function useDiffEngine() {
  return {
    computeDiff,
    extractColumns,
    filterDiffRows,
  };
}

