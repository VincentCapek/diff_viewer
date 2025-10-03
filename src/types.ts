/**
 * Core type definitions for the JSON/CSV Diff Viewer
 */

/**
 * Recursive value type for dataset records
 */
export type RecordValue = 
  | string 
  | number 
  | boolean 
  | null 
  | Record<string, unknown> 
  | RecordValue[];

/**
 * Single row in a dataset (key-value pairs)
 */
export interface Row {
  [key: string]: RecordValue;
}

/**
 * Dataset containing multiple rows
 */
export interface Dataset {
  rows: Row[];
}

/**
 * Type of difference for a row
 */
export type DiffKind = 'added' | 'removed' | 'modified' | 'unchanged';

/**
 * Cell-level diff information
 */
export interface DiffCell {
  key: string;
  left?: RecordValue;
  right?: RecordValue;
  changed: boolean;
  delta?: number; // for numeric fields
}

/**
 * Row-level diff information
 */
export interface DiffRow {
  id: string; // composite key identifier
  kind: DiffKind;
  cells: DiffCell[];
}

/**
 * Complete diff result with metadata
 */
export interface DiffResult {
  rows: DiffRow[];
  counts: {
    added: number;
    removed: number;
    modified: number;
    unchanged: number;
  };
}

/**
 * Configuration for diff computation
 */
export interface DiffRules {
  /** Columns that define row identity (composite keys supported) */
  primaryKeys: string[];
  
  /** Map Left field names to Right field names (supports dot paths) */
  fieldMap: Record<string, string>;
  
  /** Fields to ignore (supports wildcards) */
  ignoreKeys: string[];
  
  /** Absolute tolerance for numeric comparison */
  numericToleranceAbs: number;
  
  /** Percentage tolerance for numeric comparison (0.1 = 10%) */
  numericTolerancePct: number;
  
  /** Treat arrays as sets (ignore order) */
  arrayAsSet: boolean;
  
  /** Case-insensitive string comparison */
  caseInsensitive: boolean;
  
  /** Coerce types ("42" == 42, "true" == true) */
  coerceTypes: boolean;
}

/**
 * Filter options for viewing diff results
 */
export interface DiffFilter {
  kind: DiffKind | 'all';
  searchText: string;
}

/**
 * File format enum
 */
export enum FileFormat {
  JSON = 'json',
  CSV = 'csv'
}

/**
 * Grouping strategy for results
 */
export type GroupingStrategy = 'none' | 'primaryKey' | 'field';

/**
 * Group of diff rows
 */
export interface DiffGroup {
  key: string;
  rows: DiffRow[];
}

