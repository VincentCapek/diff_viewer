<script setup lang="ts">
/**
 * Summary statistics and export controls
 */

import type { DiffResult } from '@/types';
import { exportJSON, exportCSV, exportHTML } from '@/utils/export';

const props = defineProps<{
  diffResult: DiffResult | null;
}>();

/**
 * Export handlers
 */
function handleExportJSON(): void {
  if (props.diffResult) {
    exportJSON(props.diffResult);
  }
}

function handleExportCSV(): void {
  if (props.diffResult) {
    exportCSV(props.diffResult);
  }
}

function handleExportHTML(): void {
  if (props.diffResult) {
    exportHTML(props.diffResult);
  }
}
</script>

<template>
  <div class="bg-white rounded-lg shadow-md p-6">
    <h2 class="text-2xl font-bold mb-4 text-gray-800">Diff Summary</h2>
    
    <div v-if="diffResult" class="space-y-4">
      <!-- Statistics badges -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4" role="region" aria-live="polite">
        <div class="bg-diff-added rounded-lg p-4 text-center">
          <div class="text-3xl font-bold text-green-800">
            {{ diffResult.counts.added }}
          </div>
          <div class="text-sm font-semibold text-green-700 mt-1">
            Added
          </div>
        </div>
        
        <div class="bg-diff-removed rounded-lg p-4 text-center">
          <div class="text-3xl font-bold text-red-800">
            {{ diffResult.counts.removed }}
          </div>
          <div class="text-sm font-semibold text-red-700 mt-1">
            Removed
          </div>
        </div>
        
        <div class="bg-diff-modified rounded-lg p-4 text-center">
          <div class="text-3xl font-bold text-yellow-800">
            {{ diffResult.counts.modified }}
          </div>
          <div class="text-sm font-semibold text-yellow-700 mt-1">
            Modified
          </div>
        </div>
        
        <div class="bg-blue-100 rounded-lg p-4 text-center">
          <div class="text-3xl font-bold text-blue-800">
            {{ diffResult.counts.unchanged }}
          </div>
          <div class="text-sm font-semibold text-blue-700 mt-1">
            Unchanged
          </div>
        </div>
      </div>
      
      <!-- Total count -->
      <div class="text-center text-sm text-gray-600">
        Total rows: <span class="font-semibold">{{ diffResult.rows.length }}</span>
      </div>
      
      <!-- Export buttons -->
      <div class="border-t pt-4">
        <p class="text-sm font-semibold mb-3 text-gray-700">Export Results:</p>
        <div class="flex flex-wrap gap-2">
          <button
            @click="handleExportJSON"
            class="flex-1 min-w-[140px] px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium text-sm flex items-center justify-center gap-2"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
            </svg>
            JSON Report
          </button>
          
          <button
            @click="handleExportCSV"
            class="flex-1 min-w-[140px] px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium text-sm flex items-center justify-center gap-2"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            CSV Export
          </button>
          
          <button
            @click="handleExportHTML"
            class="flex-1 min-w-[140px] px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium text-sm flex items-center justify-center gap-2"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
            HTML Report
          </button>
        </div>
      </div>
    </div>
    
    <!-- Empty state -->
    <div v-else class="text-center py-8 text-gray-500">
      <svg class="mx-auto h-12 w-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      <p>Upload datasets to see diff summary</p>
    </div>
  </div>
</template>

