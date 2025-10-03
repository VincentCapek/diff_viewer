<script setup lang="ts">
/**
 * Main application component with state management and layout
 */

import { ref, computed, watch } from 'vue';
import UploadPanel from './components/UploadPanel.vue';
import DiffControls from './components/DiffControls.vue';
import DiffSummary from './components/DiffSummary.vue';
import DiffTable from './components/DiffTable.vue';
import type { Dataset, DiffRules, DiffFilter, DiffResult } from './types';
import { normalize, extractKeys } from './composables/useCsvJson';
import { computeDiff, extractColumns, filterDiffRows } from './composables/useDiffEngine';

// Application state
const leftDataset = ref<Dataset | null>(null);
const rightDataset = ref<Dataset | null>(null);
const leftFilename = ref<string>('');
const rightFilename = ref<string>('');

const diffRules = ref<DiffRules>({
  primaryKeys: [],
  fieldMap: {},
  ignoreKeys: [],
  numericToleranceAbs: 0.01,
  numericTolerancePct: 0.01,
  arrayAsSet: true,
  caseInsensitive: false,
  coerceTypes: true,
});

const diffFilter = ref<DiffFilter>({
  kind: 'all',
  searchText: '',
});

const rawDiffResult = ref<DiffResult | null>(null);
const computing = ref(false);

/**
 * All available keys from both datasets
 */
const availableKeys = computed<string[]>(() => {
  const keys = new Set<string>();
  
  if (leftDataset.value) {
    extractKeys(leftDataset.value).forEach(k => keys.add(k));
  }
  
  if (rightDataset.value) {
    extractKeys(rightDataset.value).forEach(k => keys.add(k));
  }
  
  return Array.from(keys).sort();
});

/**
 * Filtered and processed diff result
 */
const filteredDiffResult = computed<DiffResult | null>(() => {
  if (!rawDiffResult.value) return null;
  
  const filtered = filterDiffRows(
    rawDiffResult.value.rows,
    diffFilter.value.kind,
    diffFilter.value.searchText
  );
  
  return {
    rows: filtered,
    counts: rawDiffResult.value.counts, // Keep original counts
  };
});

/**
 * Columns to display in table
 */
const displayColumns = computed<string[]>(() => {
  if (!rawDiffResult.value) return [];
  return extractColumns(rawDiffResult.value);
});

/**
 * Handle left dataset loaded
 */
function handleLeftLoaded(dataset: Dataset, filename: string): void {
  leftDataset.value = dataset;
  leftFilename.value = filename;
  computeDiffIfReady();
}

/**
 * Handle right dataset loaded
 */
function handleRightLoaded(dataset: Dataset, filename: string): void {
  rightDataset.value = dataset;
  rightFilename.value = filename;
  computeDiffIfReady();
}

/**
 * Handle rules changed
 */
function handleRulesChanged(rules: DiffRules): void {
  diffRules.value = rules;
  computeDiffIfReady();
}

/**
 * Handle filter changed
 */
function handleFilterChanged(filter: DiffFilter): void {
  diffFilter.value = filter;
}

/**
 * Compute diff if both datasets are loaded
 */
function computeDiffIfReady(): void {
  if (!leftDataset.value || !rightDataset.value) {
    rawDiffResult.value = null;
    return;
  }
  
  computing.value = true;
  
  // Use setTimeout to keep UI responsive
  setTimeout(() => {
    try {
      // Normalize datasets
      const normalizedLeft = normalize(leftDataset.value!, diffRules.value);
      const normalizedRight = normalize(rightDataset.value!, diffRules.value);
      
      // Compute diff
      rawDiffResult.value = computeDiff(normalizedLeft, normalizedRight, diffRules.value);
    } catch (error) {
      console.error('Error computing diff:', error);
      rawDiffResult.value = null;
    } finally {
      computing.value = false;
    }
  }, 10);
}

/**
 * Watch for rule changes and recompute
 */
watch(diffRules, () => {
  computeDiffIfReady();
}, { deep: true });
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
    <!-- Header -->
    <header class="bg-white shadow-sm border-b border-gray-200">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div class="flex items-center justify-between">
          <div>
            <h1 class="text-3xl font-bold text-gray-900">
              📊 JSON/CSV Diff Viewer
            </h1>
            <p class="mt-1 text-sm text-gray-600">
              Compare datasets with precision and clarity
            </p>
          </div>
          
          <!-- Dataset indicators -->
          <div class="flex gap-4 text-sm">
            <div
              v-if="leftFilename"
              class="flex items-center gap-2 px-3 py-1 bg-blue-100 text-blue-800 rounded-full"
            >
              <span class="font-semibold">L:</span>
              <span>{{ leftFilename }}</span>
            </div>
            <div
              v-if="rightFilename"
              class="flex items-center gap-2 px-3 py-1 bg-purple-100 text-purple-800 rounded-full"
            >
              <span class="font-semibold">R:</span>
              <span>{{ rightFilename }}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
    
    <!-- Main content -->
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div class="space-y-6">
        <!-- Upload Panel -->
        <UploadPanel
          @left-loaded="handleLeftLoaded"
          @right-loaded="handleRightLoaded"
        />
        
        <!-- Controls and Summary Grid (only shown when both files are loaded) -->
        <div v-if="leftDataset && rightDataset" class="grid lg:grid-cols-3 gap-6">
          <!-- Diff Controls -->
          <div class="lg:col-span-2">
            <DiffControls
              :available-keys="availableKeys"
              :disabled="false"
              @rules-changed="handleRulesChanged"
              @filter-changed="handleFilterChanged"
            />
          </div>
          
          <!-- Diff Summary -->
          <div>
            <DiffSummary :diff-result="rawDiffResult" />
          </div>
        </div>
        
        <!-- Computing indicator (only shown when both files are loaded) -->
        <div
          v-if="computing && leftDataset && rightDataset"
          class="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center"
          role="status"
          aria-live="polite"
        >
          <div class="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mb-2"></div>
          <p class="text-sm text-blue-700 font-medium">Computing diff...</p>
        </div>
        
        <!-- Diff Table (only shown when both files are loaded) -->
        <DiffTable
          v-if="filteredDiffResult && leftDataset && rightDataset"
          :rows="filteredDiffResult.rows"
          :columns="displayColumns"
        />
        
        <!-- Empty state when no data -->
        <div
          v-else-if="!leftDataset || !rightDataset"
          class="bg-white rounded-lg shadow-md p-12 text-center"
        >
          <svg class="mx-auto h-16 w-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <h3 class="text-xl font-semibold text-gray-700 mb-2">
            Get Started
          </h3>
          <p class="text-gray-600 mb-4">
            Upload or load sample datasets to begin comparing
          </p>
          <div class="flex flex-col gap-2 max-w-md mx-auto text-left">
            <div class="flex items-start gap-3">
              <span class="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold">1</span>
              <p class="text-sm text-gray-700">Upload JSON or CSV files for both left and right datasets</p>
            </div>
            <div class="flex items-start gap-3">
              <span class="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold">2</span>
              <p class="text-sm text-gray-700">Configure primary keys and comparison rules</p>
            </div>
            <div class="flex items-start gap-3">
              <span class="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold">3</span>
              <p class="text-sm text-gray-700">Review differences and export results</p>
            </div>
          </div>
        </div>
      </div>
    </main>
    
    <!-- Footer -->
    <footer class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center text-sm text-gray-600">
      <p>Built with Vue 3 + TypeScript + Vite • All processing happens in your browser</p>
    </footer>
  </div>
</template>
