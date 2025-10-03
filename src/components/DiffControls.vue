<script setup lang="ts">
/**
 * Diff configuration controls
 */

import { ref, computed, watch } from 'vue';
import type { DiffRules, DiffFilter } from '@/types';

defineProps<{
  availableKeys: string[];
  disabled?: boolean;
}>();

const emit = defineEmits<{
  rulesChanged: [rules: DiffRules];
  filterChanged: [filter: DiffFilter];
}>();

// Diff rules state
const primaryKeys = ref<string[]>([]);
const fieldMappings = ref<Array<{ left: string; right: string }>>([]);
const ignoreKeys = ref<string[]>([]);
const ignoreInput = ref('');
const numericToleranceAbs = ref(0.01);
const numericTolerancePct = ref(0.01);
const arrayAsSet = ref(true);
const caseInsensitive = ref(false);
const coerceTypes = ref(true);

// Filter state
const kindFilter = ref<'all' | 'added' | 'removed' | 'modified' | 'unchanged'>('all');
const searchText = ref('');

// Show advanced options
const showAdvanced = ref(false);

/**
 * Computed rules object
 */
const rules = computed<DiffRules>(() => {
  const fieldMap: Record<string, string> = {};
  fieldMappings.value.forEach(m => {
    if (m.left && m.right) {
      fieldMap[m.left] = m.right;
    }
  });
  
  return {
    primaryKeys: primaryKeys.value,
    fieldMap,
    ignoreKeys: ignoreKeys.value,
    numericToleranceAbs: numericToleranceAbs.value,
    numericTolerancePct: numericTolerancePct.value / 100, // Convert percentage to decimal
    arrayAsSet: arrayAsSet.value,
    caseInsensitive: caseInsensitive.value,
    coerceTypes: coerceTypes.value,
  };
});

/**
 * Computed filter object
 */
const filter = computed<DiffFilter>(() => ({
  kind: kindFilter.value,
  searchText: searchText.value,
}));

/**
 * Watch for changes and emit
 */
watch(rules, (newRules) => {
  emit('rulesChanged', newRules);
}, { deep: true });

watch(filter, (newFilter) => {
  emit('filterChanged', newFilter);
}, { deep: true });

/**
 * Add field mapping
 */
function addFieldMapping(): void {
  fieldMappings.value.push({ left: '', right: '' });
}

/**
 * Remove field mapping
 */
function removeFieldMapping(index: number): void {
  fieldMappings.value.splice(index, 1);
}

/**
 * Add ignore key
 */
function addIgnoreKey(): void {
  const key = ignoreInput.value.trim();
  if (key && !ignoreKeys.value.includes(key)) {
    ignoreKeys.value.push(key);
    ignoreInput.value = '';
  }
}

/**
 * Remove ignore key
 */
function removeIgnoreKey(key: string): void {
  ignoreKeys.value = ignoreKeys.value.filter(k => k !== key);
}

/**
 * Reset to defaults
 */
function resetDefaults(): void {
  primaryKeys.value = [];
  fieldMappings.value = [];
  ignoreKeys.value = [];
  numericToleranceAbs.value = 0.01;
  numericTolerancePct.value = 0.01;
  arrayAsSet.value = true;
  caseInsensitive.value = false;
  coerceTypes.value = true;
  kindFilter.value = 'all';
  searchText.value = '';
}
</script>

<template>
  <div class="bg-white rounded-lg shadow-md p-6">
    <div class="flex items-center justify-between mb-4">
      <h2 class="text-2xl font-bold text-gray-800">Diff Configuration</h2>
      <button
        @click="resetDefaults"
        class="text-sm px-3 py-1 text-gray-600 hover:text-gray-900:text-white transition-colors"
        :disabled="disabled"
      >
        Reset
      </button>
    </div>
    
    <!-- Primary Keys -->
    <div class="mb-4">
      <label class="block text-sm font-semibold mb-2 text-gray-700">
        Primary Key(s)
        <span class="text-xs font-normal text-gray-500"> (Select columns that identify unique rows)</span>
      </label>
      <select
        v-model="primaryKeys"
        multiple
        :disabled="disabled"
        class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-900 disabled:opacity-50"
        size="3"
      >
        <option v-for="key in availableKeys" :key="key" :value="key">
          {{ key }}
        </option>
      </select>
      <p class="text-xs text-gray-500 mt-1">
        Hold Ctrl/Cmd to select multiple. If none selected, rows compared by index.
      </p>
    </div>
    
    <!-- Filters -->
    <div class="mb-4">
      <label class="block text-sm font-semibold mb-2 text-gray-700">Filter Results</label>
      <div class="flex gap-2 mb-2">
        <button
          v-for="kind in ['all', 'added', 'removed', 'modified', 'unchanged']"
          :key="kind"
          @click="kindFilter = kind as any"
          class="flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
          :class="[
            kindFilter === kind
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200:bg-gray-600'
          ]"
        >
          {{ kind }}
        </button>
      </div>
      <input
        v-model="searchText"
        type="text"
        placeholder="Search by ID or value..."
        class="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-900"
      />
    </div>
    
    <!-- Advanced Options Toggle -->
    <button
      @click="showAdvanced = !showAdvanced"
      class="w-full mb-4 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200:bg-gray-600 transition-colors flex items-center justify-between"
    >
      <span class="font-semibold">Advanced Options</span>
      <svg
        class="w-5 h-5 transition-transform"
        :class="{ 'rotate-180': showAdvanced }"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
      </svg>
    </button>
    
    <!-- Advanced Options Panel -->
    <div v-show="showAdvanced" class="space-y-4">
      <!-- Field Mappings -->
      <div>
        <label class="block text-sm font-semibold mb-2 text-gray-700">
          Field Mappings
          <span class="text-xs font-normal text-gray-500"> (Map Left field names to Right)</span>
        </label>
        <div class="space-y-2">
          <div
            v-for="(mapping, index) in fieldMappings"
            :key="index"
            class="flex gap-2"
          >
            <select
              v-model="mapping.left"
              :disabled="disabled"
              class="flex-1 px-3 py-2 border rounded-lg bg-white text-gray-900 text-sm"
            >
              <option value="">Select left field...</option>
              <option v-for="key in availableKeys" :key="key" :value="key">{{ key }}</option>
            </select>
            <span class="self-center text-gray-500">→</span>
            <select
              v-model="mapping.right"
              :disabled="disabled"
              class="flex-1 px-3 py-2 border rounded-lg bg-white text-gray-900 text-sm"
            >
              <option value="">Select right field...</option>
              <option v-for="key in availableKeys" :key="key" :value="key">{{ key }}</option>
            </select>
            <button
              @click="removeFieldMapping(index)"
              :disabled="disabled"
              class="px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200:bg-red-800 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
        <button
          @click="addFieldMapping"
          :disabled="disabled"
          class="mt-2 px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200:bg-blue-800 transition-colors text-sm"
        >
          + Add Mapping
        </button>
      </div>
      
      <!-- Ignore Keys -->
      <div>
        <label class="block text-sm font-semibold mb-2 text-gray-700">
          Ignore Fields
          <span class="text-xs font-normal text-gray-500"> (Wildcards supported: * and ?)</span>
        </label>
        <div class="flex gap-2 mb-2">
          <input
            v-model="ignoreInput"
            type="text"
            placeholder="Field name or pattern..."
            :disabled="disabled"
            @keyup.enter="addIgnoreKey"
            class="flex-1 px-3 py-2 border rounded-lg bg-white text-gray-900 text-sm"
          />
          <button
            @click="addIgnoreKey"
            :disabled="disabled"
            class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
          >
            Add
          </button>
        </div>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="key in ignoreKeys"
            :key="key"
            class="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
          >
            {{ key }}
            <button
              @click="removeIgnoreKey(key)"
              :disabled="disabled"
              class="ml-1 hover:text-red-600:text-red-400"
            >
              ✕
            </button>
          </span>
        </div>
      </div>
      
      <!-- Numeric Tolerances -->
      <div class="grid md:grid-cols-2 gap-4">
        <div>
          <label class="block text-sm font-semibold mb-2 text-gray-700">
            Absolute Tolerance
          </label>
          <input
            v-model.number="numericToleranceAbs"
            type="number"
            step="0.001"
            min="0"
            :disabled="disabled"
            class="w-full px-3 py-2 border rounded-lg bg-white text-gray-900"
          />
          <p class="text-xs text-gray-500 mt-1">e.g., 0.01 means ±0.01</p>
        </div>
        <div>
          <label class="block text-sm font-semibold mb-2 text-gray-700">
            Percentage Tolerance (%)
          </label>
          <input
            v-model.number="numericTolerancePct"
            type="number"
            step="0.1"
            min="0"
            max="100"
            :disabled="disabled"
            class="w-full px-3 py-2 border rounded-lg bg-white text-gray-900"
          />
          <p class="text-xs text-gray-500 mt-1">e.g., 1 means ±1%</p>
        </div>
      </div>
      
      <!-- Boolean Options -->
      <div class="space-y-2">
        <label class="flex items-center cursor-pointer">
          <input
            v-model="arrayAsSet"
            type="checkbox"
            :disabled="disabled"
            class="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <span class="ml-2 text-sm text-gray-700">
            Compare arrays as sets (ignore order)
          </span>
        </label>
        
        <label class="flex items-center cursor-pointer">
          <input
            v-model="caseInsensitive"
            type="checkbox"
            :disabled="disabled"
            class="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <span class="ml-2 text-sm text-gray-700">
            Case-insensitive string comparison
          </span>
        </label>
        
        <label class="flex items-center cursor-pointer">
          <input
            v-model="coerceTypes"
            type="checkbox"
            :disabled="disabled"
            class="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <span class="ml-2 text-sm text-gray-700">
            Coerce types ("42" == 42, "true" == true)
          </span>
        </label>
      </div>
    </div>
  </div>
</template>

