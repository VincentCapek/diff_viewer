<script setup lang="ts">
/**
 * File upload panel with drag-drop and sample data presets
 */

import { ref } from 'vue';
import type { Dataset } from '@/types';
import { parseFile } from '@/composables/useCsvJson';

const emit = defineEmits<{
  leftLoaded: [dataset: Dataset, filename: string];
  rightLoaded: [dataset: Dataset, filename: string];
}>();

const leftFile = ref<File | null>(null);
const rightFile = ref<File | null>(null);
const leftFilename = ref<string>('');
const rightFilename = ref<string>('');
const leftDragOver = ref(false);
const rightDragOver = ref(false);
const loading = ref(false);
const error = ref<string>('');

/**
 * Handle file selection
 */
async function handleFileSelect(side: 'left' | 'right', event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  if (!input.files?.length) return;
  
  const file = input.files[0];
  await loadFile(side, file);
}

/**
 * Handle drag and drop
 */
function handleDrop(side: 'left' | 'right', event: DragEvent): void {
  event.preventDefault();
  if (side === 'left') leftDragOver.value = false;
  else rightDragOver.value = false;
  
  const file = event.dataTransfer?.files[0];
  if (file) {
    loadFile(side, file);
  }
}

/**
 * Load and parse file
 */
async function loadFile(side: 'left' | 'right', file: File): Promise<void> {
  loading.value = true;
  error.value = '';
  
  try {
    const dataset = await parseFile(file);
    
    if (side === 'left') {
      leftFile.value = file;
      leftFilename.value = file.name;
      emit('leftLoaded', dataset, file.name);
    } else {
      rightFile.value = file;
      rightFilename.value = file.name;
      emit('rightLoaded', dataset, file.name);
    }
  } catch (err) {
    error.value = `Failed to parse ${file.name}: ${err}`;
    console.error(err);
  } finally {
    loading.value = false;
  }
}

/**
 * Load sample data
 */
function loadSample(sampleId: number): void {
  const samples = getSampleData();
  const sample = samples[sampleId];
  
  if (!sample) return;
  
  emit('leftLoaded', sample.left, `Sample ${sampleId + 1} - Left`);
  emit('rightLoaded', sample.right, `Sample ${sampleId + 1} - Right`);
  
  leftFilename.value = `Sample ${sampleId + 1} - Left`;
  rightFilename.value = `Sample ${sampleId + 1} - Right`;
}

/**
 * Sample datasets for demo
 */
function getSampleData() {
  return [
    // Sample 1: Employee data with renamed fields and numeric tolerance
    {
      left: {
        rows: [
          { id: 1, full_name: 'John Doe', dept: 'Engineering', salary: 100000, skills: ['JavaScript', 'Python'] },
          { id: 2, full_name: 'Jane Smith', dept: 'Marketing', salary: 85000, skills: ['SEO', 'Content'] },
          { id: 3, full_name: 'Bob Wilson', dept: 'Sales', salary: 90000, skills: ['Negotiation', 'CRM'] },
        ]
      },
      right: {
        rows: [
          { id: 1, name: 'John Doe', dept: 'Engineering', salary: 100050, skills: ['Python', 'JavaScript'] },
          { id: 2, name: 'Jane Smith', dept: 'Marketing', salary: 85100, skills: ['Content', 'SEO'] },
          { id: 4, name: 'Alice Brown', dept: 'HR', salary: 75000, skills: ['Recruiting', 'Training'] },
        ]
      }
    },
    // Sample 2: Product catalog with nested data
    {
      left: {
        rows: [
          { sku: 'PROD-001', title: 'Laptop Pro', price: 1299.99, stock: 45, tags: ['electronics', 'computers'] },
          { sku: 'PROD-002', title: 'Wireless Mouse', price: 29.99, stock: 150, tags: ['accessories', 'peripherals'] },
          { sku: 'PROD-003', title: 'USB-C Cable', price: 12.99, stock: 200, tags: ['cables', 'accessories'] },
        ]
      },
      right: {
        rows: [
          { sku: 'PROD-001', title: 'Laptop Pro', price: 1249.99, stock: 42, tags: ['computers', 'electronics'] },
          { sku: 'PROD-002', title: 'Wireless Mouse', price: 29.99, stock: 155, tags: ['peripherals', 'accessories'] },
          { sku: 'PROD-004', title: 'Keyboard Mechanical', price: 89.99, stock: 75, tags: ['keyboards', 'gaming'] },
        ]
      }
    }
  ];
}
</script>

<template>
  <div class="bg-white rounded-lg shadow-md p-6">
    <h2 class="text-2xl font-bold mb-4 text-gray-800">Upload Datasets</h2>
    
    <!-- Error message -->
    <div v-if="error" class="mb-4 p-3 bg-red-100 text-red-700 rounded" role="alert">
      {{ error }}
    </div>
    
    <!-- File upload areas -->
    <div class="grid md:grid-cols-2 gap-6 mb-6">
      <!-- Left dataset -->
      <div>
        <label class="block text-sm font-semibold mb-2 text-gray-700">
          Left Dataset
        </label>
        <div
          class="border-2 border-dashed rounded-lg p-8 text-center transition-colors"
          :class="[
            leftDragOver 
              ? 'border-blue-500 bg-blue-50' 
              : 'border-gray-300 hover:border-gray-400'
          ]"
          @dragover.prevent="leftDragOver = true"
          @dragleave.prevent="leftDragOver = false"
          @drop="handleDrop('left', $event)"
        >
          <input
            type="file"
            id="left-file"
            class="hidden"
            accept=".json,.csv"
            @change="handleFileSelect('left', $event)"
          />
          <label
            for="left-file"
            class="cursor-pointer block"
          >
            <svg class="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
              <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <p class="mt-2 text-sm text-gray-600">
              <span class="font-semibold text-blue-600">Click to upload</span> or drag and drop
            </p>
            <p class="text-xs text-gray-500">JSON or CSV files</p>
          </label>
          <p v-if="leftFilename" class="mt-3 text-sm font-medium text-green-600">
            ✓ {{ leftFilename }}
          </p>
        </div>
      </div>
      
      <!-- Right dataset -->
      <div>
        <label class="block text-sm font-semibold mb-2 text-gray-700">
          Right Dataset
        </label>
        <div
          class="border-2 border-dashed rounded-lg p-8 text-center transition-colors"
          :class="[
            rightDragOver 
              ? 'border-blue-500 bg-blue-50' 
              : 'border-gray-300 hover:border-gray-400'
          ]"
          @dragover.prevent="rightDragOver = true"
          @dragleave.prevent="rightDragOver = false"
          @drop="handleDrop('right', $event)"
        >
          <input
            type="file"
            id="right-file"
            class="hidden"
            accept=".json,.csv"
            @change="handleFileSelect('right', $event)"
          />
          <label
            for="right-file"
            class="cursor-pointer block"
          >
            <svg class="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
              <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <p class="mt-2 text-sm text-gray-600">
              <span class="font-semibold text-blue-600">Click to upload</span> or drag and drop
            </p>
            <p class="text-xs text-gray-500">JSON or CSV files</p>
          </label>
          <p v-if="rightFilename" class="mt-3 text-sm font-medium text-green-600">
            ✓ {{ rightFilename }}
          </p>
        </div>
      </div>
    </div>
    
    <!-- Sample data buttons -->
    <div class="border-t border-gray-200 pt-4">
      <p class="text-sm font-semibold mb-2 text-gray-700">Quick Samples:</p>
      <div class="flex flex-wrap gap-2">
        <button
          @click="loadSample(0)"
          class="px-4 py-2 bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200 transition-colors text-sm font-medium"
        >
          📊 Sample 1: Employees
        </button>
        <button
          @click="loadSample(1)"
          class="px-4 py-2 bg-purple-100 text-purple-700 rounded hover:bg-purple-200 transition-colors text-sm font-medium"
        >
          🛍️ Sample 2: Products
        </button>
      </div>
    </div>
    
    <!-- Loading indicator -->
    <div v-if="loading" class="mt-4 text-center">
      <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      <p class="mt-2 text-sm text-gray-600">Parsing file...</p>
    </div>
  </div>
</template>

