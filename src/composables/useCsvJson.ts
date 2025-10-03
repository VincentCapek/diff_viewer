/**
 * CSV and JSON parsing utilities with normalization
 */

import Papa from 'papaparse';
import type { Dataset, Row, RecordValue, DiffRules } from '@/types';

/**
 * Parse a file (JSON or CSV) and return a normalized dataset
 * @param file - File to parse
 * @returns Promise resolving to Dataset
 */
export async function parseFile(file: File): Promise<Dataset> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  
  if (extension === 'json') {
    return parseJSON(file);
  } else if (extension === 'csv') {
    return parseCSV(file);
  } else {
    // Try JSON first, fall back to CSV
    try {
      return await parseJSON(file);
    } catch {
      return parseCSV(file);
    }
  }
}

/**
 * Parse JSON file
 */
async function parseJSON(file: File): Promise<Dataset> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const data = JSON.parse(text);
        
        // Ensure we have an array
        const rows = Array.isArray(data) ? data : [data];
        
        resolve({ rows });
      } catch (error) {
        reject(new Error(`JSON parse error: ${error}`));
      }
    };
    
    reader.onerror = () => reject(new Error('File read error'));
    reader.readAsText(file);
  });
}

/**
 * Parse CSV file using PapaParse
 */
async function parseCSV(file: File): Promise<Dataset> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      dynamicTyping: false, // We'll handle type coercion ourselves
      skipEmptyLines: true,
      transformHeader: (header: string) => header.trim(),
      complete: (results: Papa.ParseResult<Row>) => {
        if (results.errors.length > 0) {
          console.warn('CSV parse warnings:', results.errors);
        }
        
        const rows = results.data as Row[];
        resolve({ rows });
      },
      error: (error: Error) => {
        reject(new Error(`CSV parse error: ${error.message}`));
      }
    });
  });
}

/**
 * Normalize dataset according to rules
 * - Apply type coercion if enabled
 * - Trim strings
 * - Apply field mapping
 */
export function normalize(dataset: Dataset, rules: Partial<DiffRules>): Dataset {
  const { coerceTypes = false, caseInsensitive = false, fieldMap = {} } = rules;
  
  const normalizedRows = dataset.rows.map(row => {
    const normalized: Row = {};
    
    for (const [key, value] of Object.entries(row)) {
      // Apply field mapping if exists
      const mappedKey = fieldMap[key] || key;
      
      // Normalize the value
      normalized[mappedKey] = normalizeValue(value, coerceTypes, caseInsensitive);
    }
    
    return normalized;
  });
  
  return { rows: normalizedRows };
}

/**
 * Normalize a single value
 */
function normalizeValue(
  value: RecordValue, 
  coerceTypes: boolean, 
  caseInsensitive: boolean
): RecordValue {
  if (value === null || value === undefined) {
    return null;
  }
  
  // Handle strings
  if (typeof value === 'string') {
    let normalized = value.trim();
    
    // Type coercion for strings
    if (coerceTypes) {
      // Try to parse as number
      if (/^-?\d+\.?\d*$/.test(normalized)) {
        const num = Number(normalized);
        if (!isNaN(num)) {
          return num;
        }
      }
      
      // Try to parse as boolean
      if (normalized.toLowerCase() === 'true') return true;
      if (normalized.toLowerCase() === 'false') return false;
      
      // Try to parse as null
      if (normalized.toLowerCase() === 'null') return null;
    }
    
    // Case insensitive
    if (caseInsensitive) {
      normalized = normalized.toLowerCase();
    }
    
    return normalized;
  }
  
  // Handle arrays
  if (Array.isArray(value)) {
    return value.map(v => normalizeValue(v, coerceTypes, caseInsensitive));
  }
  
  // Handle objects (shallow normalization)
  if (typeof value === 'object' && value !== null) {
    const normalized: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      normalized[k] = normalizeValue(v as RecordValue, coerceTypes, caseInsensitive);
    }
    return normalized;
  }
  
  // Numbers, booleans pass through
  return value;
}

/**
 * Get all unique keys from a dataset
 */
export function extractKeys(dataset: Dataset): string[] {
  const keySet = new Set<string>();
  
  for (const row of dataset.rows) {
    for (const key of Object.keys(row)) {
      keySet.add(key);
    }
  }
  
  return Array.from(keySet).sort();
}

/**
 * Get value at dot path (e.g., "user.name")
 */
export function getValueAtPath(obj: Row, path: string): RecordValue | undefined {
  const parts = path.split('.');
  let current: any = obj;
  
  for (const part of parts) {
    if (current === null || current === undefined) {
      return undefined;
    }
    current = current[part];
  }
  
  return current as RecordValue;
}

/**
 * Set value at dot path
 */
export function setValueAtPath(obj: Row, path: string, value: RecordValue): void {
  const parts = path.split('.');
  let current: any = obj;
  
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (!(part in current) || typeof current[part] !== 'object') {
      current[part] = {};
    }
    current = current[part];
  }
  
  current[parts[parts.length - 1]] = value;
}

/**
 * Flatten nested object to dot notation
 */
export function flattenObject(obj: Row, prefix = ''): Record<string, RecordValue> {
  const result: Record<string, RecordValue> = {};
  
  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}.${key}` : key;
    
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flattenObject(value as Row, newKey));
    } else {
      result[newKey] = value;
    }
  }
  
  return result;
}

/**
 * Composable hook for CSV/JSON operations
 */
export function useCsvJson() {
  return {
    parseFile,
    normalize,
    extractKeys,
    getValueAtPath,
    setValueAtPath,
    flattenObject,
  };
}

