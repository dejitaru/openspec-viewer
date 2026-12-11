<script setup lang="ts">
import type { Requirement } from "../../lib/specParser";
import { renderMd } from "../../lib/markdown";
import ScenarioCards from "./ScenarioCards.vue";

defineProps<{ requirement: Requirement | null }>();
</script>

<template>
  <div v-if="requirement">
    <h2 class="text-lg font-bold text-slate-100 mb-3">📌 {{ requirement.name }}</h2>
    <div
      v-if="requirement.description"
      class="text-sm text-slate-200 leading-relaxed prose prose-invert max-w-none mb-4"
      v-html="renderMd(requirement.description)"
    />
    <ScenarioCards v-if="requirement.scenarios.length" :scenarios="requirement.scenarios" />
  </div>
  <p v-else class="text-xs text-slate-500">Select a requirement to see its details.</p>
</template>
