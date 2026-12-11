<script setup lang="ts">
import { computed, ref } from "vue";
import ProjectSwitcher from "./ProjectSwitcher.vue";
import {
  changeFolderOf,
  changeLabel,
  filterEntries,
  groupChanges,
  isArchived,
  type OpenSpecEntry,
} from "../lib/changes";

const props = defineProps<{
  rootPath: string;
  specs: OpenSpecEntry[];
  changes: OpenSpecEntry[];
  activeFilePath: string;
  activeChangeFolder: string;
}>();

const emit = defineEmits<{
  goHome: [];
  openProject: [path: string];
  pickFolder: [];
  selectChange: [folder: string];
  selectFile: [entry: OpenSpecEntry];
  openSettings: [];
}>();

const fileFilter = ref("");
const filterInput = ref<HTMLInputElement | null>(null);
const collapsedSpecs = ref(true);
const collapsedChanges = ref(false);
const collapsedArchive = ref(true);

const filteredSpecs = computed(() => filterEntries(props.specs, fileFilter.value));
const filteredChanges = computed(() => filterEntries(props.changes, fileFilter.value));

const visibleGroups = computed(() => {
  const matching = new Set(filteredChanges.value.map((e) => changeFolderOf(e.relative)));
  return groupChanges(props.changes).filter((g) => matching.has(g.folder));
});
const groupedChangeFolders = computed(() => visibleGroups.value.filter((g) => !isArchived(g.folder)));
const archivedChangeFolders = computed(() => visibleGroups.value.filter((g) => isArchived(g.folder)));

function focusFilter(select = false) {
  filterInput.value?.focus();
  if (select) filterInput.value?.select();
}

/** Called when a different project is opened. */
function resetCollapse() {
  collapsedSpecs.value = true;
  collapsedChanges.value = false;
  collapsedArchive.value = true;
}

defineExpose({ focusFilter, resetCollapse });
</script>

<template>
  <aside class="w-64 border-r border-slate-800 bg-slate-900/50 p-4 flex flex-col shrink-0">
    <div class="flex gap-2 items-stretch mb-3">
      <ProjectSwitcher
        :currentPath="rootPath"
        class="flex-1 min-w-0"
        @openProject="(p: string) => emit('openProject', p)"
        @pickFolder="emit('pickFolder')"
      />
      <button
        class="shrink-0 px-2.5 rounded bg-slate-800/80 border border-slate-700 hover:bg-slate-700/80 text-slate-400 hover:text-slate-200 transition cursor-pointer flex items-center justify-center"
        title="Back to home"
        @click="emit('goHome')"
      >
        <svg
          class="w-4 h-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M3 10.5l9-7 9 7V20a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1v-9.5z"
          />
        </svg>
      </button>
    </div>

    <input
      ref="filterInput"
      v-model="fileFilter"
      type="text"
      placeholder="Filter specs &amp; changes…"
      class="w-full text-[11px] font-mono px-2 py-1.5 mb-3 rounded bg-slate-900 border border-slate-700 text-slate-200 focus:outline-none focus:border-emerald-600"
    />

    <div class="space-y-4 overflow-y-auto flex-1">
      <div v-if="filteredChanges.length">
        <button
          class="w-full flex items-center justify-between mb-1 cursor-pointer group"
          @click="collapsedChanges = !collapsedChanges"
        >
          <h3 class="text-[10px] font-mono uppercase tracking-wider text-slate-500 group-hover:text-slate-300">
            🛠️ Changes
          </h3>
          <svg
            class="w-3 h-3 text-slate-500 transition-transform"
            :class="collapsedChanges ? '' : 'rotate-180'"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <div v-if="!collapsedChanges" class="space-y-1">
          <button
            v-for="group in groupedChangeFolders"
            :key="group.folder"
            :class="[
              'w-full flex items-center gap-1.5 text-left text-xs p-2 rounded truncate font-mono transition',
              activeChangeFolder === group.folder
                ? 'bg-slate-800 text-emerald-400 font-bold'
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200',
            ]"
            @click="emit('selectChange', group.folder)"
          >
            <span class="shrink-0">📁</span>
            <span class="truncate">{{ group.folder }}</span>
          </button>

          <div v-if="archivedChangeFolders.length">
            <button
              class="w-full flex items-center gap-1.5 text-left text-xs p-2 rounded truncate font-mono text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 transition cursor-pointer"
              @click="collapsedArchive = !collapsedArchive"
            >
              <span class="flex-1 truncate">🗄️ archive</span>
              <svg
                class="w-3 h-3 text-slate-500 shrink-0 transition-transform"
                :class="collapsedArchive ? '' : 'rotate-180'"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <div v-if="!collapsedArchive" class="pl-4 space-y-1 mt-1">
              <button
                v-for="group in archivedChangeFolders"
                :key="group.folder"
                :class="[
                  'w-full flex items-center gap-1.5 text-left text-xs p-2 rounded truncate font-mono transition',
                  activeChangeFolder === group.folder
                    ? 'bg-slate-800 text-emerald-400 font-bold'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200',
                ]"
                @click="emit('selectChange', group.folder)"
              >
                <span class="shrink-0">🗄️</span>
                <span class="truncate">{{ changeLabel(group.folder) }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="filteredSpecs.length">
        <button
          class="w-full flex items-center justify-between mb-1 cursor-pointer group"
          @click="collapsedSpecs = !collapsedSpecs"
        >
          <h3 class="text-[10px] font-mono uppercase tracking-wider text-slate-500 group-hover:text-slate-300">
            📄 Specs
          </h3>
          <svg
            class="w-3 h-3 text-slate-500 transition-transform"
            :class="collapsedSpecs ? '' : 'rotate-180'"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <div v-if="!collapsedSpecs" class="space-y-1">
          <button
            v-for="entry in filteredSpecs"
            :key="entry.path"
            :class="[
              'w-full text-left text-xs p-2 rounded truncate font-mono transition',
              activeFilePath === entry.path
                ? 'bg-slate-800 text-emerald-400 font-bold'
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200',
            ]"
            @click="emit('selectFile', entry)"
          >
            {{ entry.relative }}
          </button>
        </div>
      </div>

      <p
        v-if="(specs.length || changes.length) && !filteredSpecs.length && !filteredChanges.length"
        class="text-xs font-mono text-slate-500"
      >
        No files match “{{ fileFilter }}”.
      </p>

      <p v-if="!specs.length && !changes.length && rootPath" class="text-xs text-slate-400 leading-relaxed">
        No OpenSpec structure found at
        <code class="font-mono text-emerald-400">{{ rootPath }}</code>. Expected:
        <code class="font-mono">openspec/specs</code> and <code class="font-mono">openspec/changes</code>.
      </p>

      <p v-if="!specs.length && !changes.length && !rootPath" class="text-xs text-slate-500 leading-relaxed">
        Select a folder containing <code class="font-mono">openspec/specs</code> and
        <code class="font-mono">openspec/changes</code>.
      </p>
    </div>

    <div class="pt-3 mt-1 border-t border-slate-800 shrink-0">
      <button
        class="w-full flex items-center gap-2 text-left text-xs p-2 rounded font-mono text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 transition cursor-pointer"
        title="Settings"
        @click="emit('openSettings')"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-4 h-4 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
          />
          <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <span>Settings</span>
      </button>
    </div>
  </aside>
</template>
