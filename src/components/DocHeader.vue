<script setup lang="ts">
import type { ChangeFileTab, ChangeGroup } from "../lib/changes";
import type { ParsedSpec } from "../lib/specParser";
import type { SpecSection } from "../lib/specSections";

defineProps<{
  activeTitle: string;
  displayPath: string;
  activeSection: string;
  activeFilePath: string;
  activeChangeGroup: ChangeGroup | null;
  changeSpecsMode: boolean;
  outlineParsed: ParsedSpec | null;
  specViewSection: SpecSection;
  showOpenQuestionsOnly: boolean;
}>();

const viewMode = defineModel<"outline" | "doc">("viewMode", { required: true });

const emit = defineEmits<{
  deleteChange: [folder: string];
  selectTab: [tab: ChangeFileTab];
  showSection: [section: SpecSection];
  openQuestions: [];
}>();
</script>

<template>
<div
  class="sticky top-0 z-20 -mx-0 px-6 py-3 bg-slate-950/95 backdrop-blur border-b border-slate-800"
>
  <div class="max-w-4xl">
    <div class="flex items-baseline gap-2">
      <button
        v-if="activeSection === 'changes' && activeChangeGroup"
        @click="emit('deleteChange', activeChangeGroup.folder)"
        class="shrink-0 text-xs px-1.5 py-0.5 rounded font-mono transition text-slate-500 hover:bg-red-950/60 hover:text-red-300"
        title="Delete this change"
      >
        ⚙️
      </button>
      <h1 class="text-lg font-bold text-slate-100 truncate">{{ activeTitle }}</h1>
    </div>
    <span
      v-if="displayPath"
      class="block text-[10px] font-mono text-slate-500 truncate mt-0.5"
      :title="displayPath"
    >
      {{ displayPath }}
    </span>
    <div class="flex items-center gap-2 mt-2 flex-wrap">
      <div v-if="activeSection === 'changes' && activeChangeGroup" class="flex flex-wrap gap-1.5">
        <button
          v-for="tab in activeChangeGroup.tabs"
          :key="tab.kind === 'specs' ? activeChangeGroup.folder + ':specs' : tab.path"
          @click="emit('selectTab', tab)"
          :class="[
            'text-[11px] px-2.5 py-1 rounded font-mono transition',
            (tab.kind === 'specs' ? changeSpecsMode : !changeSpecsMode && activeFilePath === tab.path)
              ? 'bg-slate-800 text-emerald-400 font-bold'
              : 'bg-slate-800/60 hover:bg-slate-700 text-slate-300',
          ]"
        >
          {{ tab.icon }} {{ tab.label }}
        </button>
      </div>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-if="outlineParsed?.purpose"
          @click="emit('showSection', 'purpose')"
          :class="[
            'text-[11px] px-2.5 py-1 rounded font-mono transition',
            specViewSection === 'purpose'
              ? 'bg-slate-800 text-emerald-400 font-bold'
              : 'bg-slate-800/60 hover:bg-slate-700 text-slate-300',
          ]"
        >
          🎯 Purpose
        </button>
        <button
          v-if="outlineParsed?.requirements.length"
          @click="emit('showSection', 'requirements')"
          :class="[
            'text-[11px] px-2.5 py-1 rounded font-mono transition',
            specViewSection === 'requirements'
              ? 'bg-slate-800 text-emerald-400 font-bold'
              : 'bg-slate-800/60 hover:bg-slate-700 text-slate-300',
          ]"
        >
          📌 Requirements ({{ outlineParsed.requirements.length }})
        </button>
        <button
          v-if="outlineParsed?.topScenarios.length"
          @click="emit('showSection', 'scenarios')"
          :class="[
            'text-[11px] px-2.5 py-1 rounded font-mono transition',
            specViewSection === 'scenarios'
              ? 'bg-slate-800 text-emerald-400 font-bold'
              : 'bg-slate-800/60 hover:bg-slate-700 text-slate-300',
          ]"
        >
          🎬 Scenarios ({{ outlineParsed.topScenarios.length }})
        </button>
        <button
          v-if="outlineParsed?.limitations"
          @click="emit('showSection', 'limitations')"
          :class="[
            'text-[11px] px-2.5 py-1 rounded font-mono transition',
            specViewSection === 'limitations'
              ? 'bg-slate-800 text-emerald-400 font-bold'
              : 'bg-slate-800/60 hover:bg-slate-700 text-slate-300',
          ]"
        >
          ⚠️ Known Limitations
        </button>
        <button
          v-if="outlineParsed?.nonGoals"
          @click="emit('showSection', 'nonGoals')"
          :class="[
            'text-[11px] px-2.5 py-1 rounded font-mono transition',
            specViewSection === 'nonGoals'
              ? 'bg-slate-800 text-emerald-400 font-bold'
              : 'bg-slate-800/60 hover:bg-slate-700 text-slate-300',
          ]"
        >
          🚫 Non-Goals
        </button>
        <button
          @click="emit('openQuestions')"
          :class="[
            'text-[11px] px-2.5 py-1 rounded font-mono transition',
            (activeSection === 'specs' && viewMode === 'outline' && specViewSection === 'openQuestions') ||
            showOpenQuestionsOnly
              ? 'bg-slate-800 text-emerald-400 font-bold'
              : 'bg-slate-800/60 hover:bg-slate-700 text-amber-300',
          ]"
        >
          ❓ Open Questions
        </button>
      </div>
      <div class="flex-1"></div>
      <div
        v-if="activeSection === 'specs'"
        class="flex gap-1 shrink-0 rounded border border-slate-800 p-0.5 bg-slate-900/60"
        title="Change view"
      >
        <button
          @click="viewMode = 'outline'"
          :class="[
            'p-1.5 rounded transition',
            viewMode === 'outline'
              ? 'bg-slate-800 text-emerald-300'
              : 'text-slate-500 hover:text-slate-300',
          ]"
          title="Outline"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
          </svg>
        </button>
        <button
          @click="viewMode = 'doc'"
          :class="[
            'p-1.5 rounded transition',
            viewMode === 'doc'
              ? 'bg-slate-800 text-emerald-300'
              : 'text-slate-500 hover:text-slate-300',
          ]"
          title="Document"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M7 3h7l5 5v13H7z" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M14 3v5h5" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M10 12h5M10 16h5" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</div>
</template>
