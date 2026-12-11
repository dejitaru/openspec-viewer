<script setup lang="ts">
import type { Scenario } from "../../lib/specParser";
import { renderMd } from "../../lib/markdown";

defineProps<{ scenarios: Scenario[] }>();
</script>

<template>
  <section class="space-y-2">
    <h3 class="text-xs font-mono uppercase tracking-wider text-cyan-400 mb-2">🎬 Scenarios</h3>
    <div
      v-for="(sc, j) in scenarios"
      :key="j"
      class="rounded-lg border border-slate-800 bg-slate-900/60 p-3"
    >
      <div class="text-xs font-mono text-cyan-300 mb-1">{{ sc.name }}</div>
      <div class="text-sm text-slate-300 prose prose-invert max-w-none" v-html="renderMd(sc.body)" />
    </div>
  </section>
</template>
