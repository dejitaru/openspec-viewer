<script setup lang="ts">
import { renderMd } from "../../lib/markdown";

defineProps<{
  title: string;
  text: string;
  /** Tailwind text color class for the heading. */
  accent?: string;
}>();
</script>

<template>
  <section>
    <h3 :class="['text-xs font-mono uppercase tracking-wider mb-2', accent ?? 'text-emerald-400']">{{ title }}</h3>
    <div class="text-sm text-slate-200 leading-relaxed prose prose-invert max-w-none" v-html="renderMd(text)" />
  </section>
</template>
