<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { open } from "@tauri-apps/plugin-dialog";
import TaskList from "./components/TaskList.vue";
import OpenQuestions from "./components/OpenQuestions.vue";
import SpecDetail from "./components/SpecDetail.vue";
import FileSidebar from "./components/FileSidebar.vue";
import ProjectHome from "./components/ProjectHome.vue";
import { useProjectsStore } from "./stores/projects";
import { parseSpec, type ParsedSpec } from "./lib/specParser";
import {
  changeFolderOf,
  changeLabel,
  groupChanges,
  preferredTab,
  type OpenSpecEntry,
} from "./lib/changes";
import { parseOpenQuestions, withOpenQuestions } from "./lib/openQuestions";
import ChangeRequirementsSidebar from "./components/ChangeRequirementsSidebar.vue";
import SettingsModal from "./components/SettingsModal.vue";
import DeleteChangeModal from "./components/DeleteChangeModal.vue";
import MarkdownSection from "./components/spec/MarkdownSection.vue";
import ScenarioCards from "./components/spec/ScenarioCards.vue";
import RequirementDetail from "./components/spec/RequirementDetail.vue";


const projectsStore = useProjectsStore();
const rootPath = ref("");
const specs = ref<OpenSpecEntry[]>([]);
const changes = ref<OpenSpecEntry[]>([]);
const activeFilePath = ref("");
const activeFileContent = ref("");
const activeSection = ref("");
const viewMode = ref<"outline" | "doc">("outline");
const openQuestionsText = ref("");
const unlisten = ref<(() => void) | null>(null);
const errorMsg = ref("");
const loading = ref(false);
const activeChangeFolder = ref("");
const sidebar = ref<InstanceType<typeof FileSidebar> | null>(null);
const settingsOpen = ref(false);
const deleteChangeTarget = ref<{ folder: string; label: string } | null>(null);
const activeTitle = computed(() => {
  if (activeSection.value === "changes" && activeChangeGroup.value) {
    return changeLabel(activeChangeGroup.value.folder);
  }
  const parts = activeFilePath.value.split("/");
  const file = parts[parts.length - 1] || "";
  if (file === "spec.md" && parts.length >= 2) {
    const parent = parts[parts.length - 2];
    return parent.charAt(0).toUpperCase() + parent.slice(1);
  }
  return file;
});

const outlineParsed = computed(() =>
  activeSection.value === "specs" && viewMode.value === "outline"
    ? parseSpec(activeFileContent.value)
    : null
);

const allGroupedChanges = computed(() => groupChanges(changes.value));

const activeChangeGroup = computed(
  () => allGroupedChanges.value.find((g) => g.folder === activeChangeFolder.value) || null
);

interface SpecBrowserFile {
  capability: string;
  path: string;
  content: string;
  parsed: ParsedSpec;
}

type SpecSection = "purpose" | "requirements" | "scenarios" | "limitations" | "nonGoals" | "openQuestions";

const changeSpecsMode = ref(false);
const changeSpecsFiles = ref<SpecBrowserFile[]>([]);
const specRequirementsMode = ref(false);
const specViewSection = ref<SpecSection>("purpose");
const selectedRequirement = ref<{ capability: string; index: number } | null>(null);

const requirementsMode = computed(
  () =>
    changeSpecsMode.value ||
    (specRequirementsMode.value && activeSection.value === "specs" && viewMode.value === "outline")
);

function showSpecSection(section: SpecSection) {
  specViewSection.value = section;
  specRequirementsMode.value = section === "requirements";
}

function defaultSpecSection(parsed: ParsedSpec | null): SpecSection {
  if (parsed?.purpose) return "purpose";
  if (parsed?.requirements.length) return "requirements";
  if (parsed?.topScenarios.length) return "scenarios";
  if (parsed?.limitations) return "limitations";
  if (parsed?.nonGoals) return "nonGoals";
  return "openQuestions";
}

const showOpenQuestionsOnly = ref(false);

function onOpenQuestionsClick() {
  if (activeSection.value === "specs" && viewMode.value === "outline") {
    showSpecSection("openQuestions");
  } else {
    showOpenQuestionsOnly.value = true;
  }
}

watch([activeFilePath, activeChangeFolder], () => {
  showOpenQuestionsOnly.value = false;
});

const specBrowserCapabilities = computed<SpecBrowserFile[]>(() => {
  if (changeSpecsMode.value) return changeSpecsFiles.value;
  if (requirementsMode.value && activeFileContent.value) {
    return [
      {
        capability: activeTitle.value,
        path: activeFilePath.value,
        content: activeFileContent.value,
        parsed: parseSpec(activeFileContent.value),
      },
    ];
  }
  return [];
});

const specBrowserOverview = computed<ParsedSpec | null>(() => {
  if (selectedRequirement.value) {
    const cap = specBrowserCapabilities.value.find((c) => c.capability === selectedRequirement.value!.capability);
    if (cap) return cap.parsed;
  }
  return specBrowserCapabilities.value[0]?.parsed ?? null;
});

const selectedRequirementData = computed(() => {
  if (!selectedRequirement.value) return null;
  const cap = specBrowserCapabilities.value.find((c) => c.capability === selectedRequirement.value!.capability);
  return cap?.parsed.requirements[selectedRequirement.value.index] ?? null;
});

function selectRequirement(capability: string, index: number) {
  selectedRequirement.value = { capability, index };
}

watch(
  () => specBrowserCapabilities.value.map((c) => c.path).join("|"),
  (key, oldKey) => {
    if (key === oldKey) return;
    const first = specBrowserCapabilities.value.find((c) => c.parsed.requirements.length);
    selectedRequirement.value = first ? { capability: first.capability, index: 0 } : null;
  }
);

async function openChangeSpecs(folder: string) {
  const group = allGroupedChanges.value.find((g) => g.folder === folder);
  if (!group || !group.specFiles.length) return;
  activeChangeFolder.value = folder;
  activeSection.value = "changes";
  changeSpecsMode.value = true;
  activeFilePath.value = "";
  activeFileContent.value = "";
  openQuestionsText.value = "";
  const results: SpecBrowserFile[] = [];
  for (const f of group.specFiles) {
    try {
      const content = await invoke<string>("read_file_content", { path: f.path });
      results.push({ capability: f.capability, path: f.path, content, parsed: parseSpec(content) });
    } catch (err) {
      setError("Error reading file: " + (err as Error).message);
    }
  }
  changeSpecsFiles.value = results;
}

async function selectChangeFolder(folder: string) {
  const group = allGroupedChanges.value.find((g) => g.folder === folder);
  if (!group) return;
  const preferred = preferredTab(group);
  if (preferred) {
    await selectFile({ path: preferred.path, relative: preferred.relative, section: "changes" });
  } else if (group.specFiles.length) {
    await openChangeSpecs(folder);
  }
}

function openDeleteChangeModal(folder: string) {
  deleteChangeTarget.value = { folder, label: changeLabel(folder) };
}

async function onChangeDeleted() {
  const deletedFolder = deleteChangeTarget.value?.folder;
  deleteChangeTarget.value = null;
  if (deletedFolder && activeChangeFolder.value === deletedFolder) {
    activeChangeFolder.value = "";
    activeFilePath.value = "";
    activeFileContent.value = "";
    changeSpecsMode.value = false;
    changeSpecsFiles.value = [];
  }
  await loadFolder();
}

function setError(err: unknown) {
  errorMsg.value = typeof err === "string" ? err : err instanceof Error ? err.message : String(err);
  console.error(errorMsg.value, err);
}

async function pickRoot() {
  errorMsg.value = "";
  let picked: string | null = null;
  try {
    picked = (await open({ directory: true })) as string | null;
  } catch (err) {
    setError("The folder dialog failed: " + (err as Error).message);
    return;
  }
  if (!picked) return;
  rootPath.value = picked;
  await projectsStore.upsert(picked);
  await setRoot(picked);
  sidebar.value?.resetCollapse();
  await loadFolder();
}

async function openProject(path: string) {
  if (path === rootPath.value) return;
  rootPath.value = path;
  await projectsStore.upsert(path);
  await setRoot(path);
  sidebar.value?.resetCollapse();
  await loadFolder();
}

function goHome() {
  rootPath.value = "";
  specs.value = [];
  changes.value = [];
  activeFilePath.value = "";
  activeFileContent.value = "";
  activeSection.value = "";
  activeChangeFolder.value = "";
  changeSpecsMode.value = false;
  changeSpecsFiles.value = [];
  specRequirementsMode.value = false;
  specViewSection.value = "purpose";
  selectedRequirement.value = null;
  openQuestionsText.value = "";
  errorMsg.value = "";
}

async function setRoot(root: string) {
  try {
    await invoke("set_root", { root });
  } catch (err) {
    console.warn("File watcher not started (non-critical):", err);
  }
}

async function loadFolder() {
  if (!rootPath.value) return;
  loading.value = true;
  errorMsg.value = "";
  try {
    const entries = await invoke<OpenSpecEntry[]>(
      "read_openspec_dir",
      { root: rootPath.value }
    );
    specs.value = entries.filter((e) => e.section === "specs");
    changes.value = entries.filter((e) => e.section === "changes");
    const all = [...specs.value, ...changes.value];
    const active = all.find((e) => e.path === activeFilePath.value);
    if (active) {
      const content = await invoke<string>("read_file_content", { path: active.path });
      activeFileContent.value = content;
      extractQuestions(content);
      if (active.section === "changes") {
        activeChangeFolder.value = changeFolderOf(active.relative);
      }
    } else if (changeSpecsMode.value && activeChangeFolder.value) {
      await openChangeSpecs(activeChangeFolder.value);
    } else if (all.length > 0) {
      selectFile(all[0]);
    } else {
      activeFileContent.value = "";
      openQuestionsText.value = "";
    }
  } catch (err) {
    setError("Error loading directory: " + (err as Error).message);
    specs.value = [];
    changes.value = [];
  } finally {
    loading.value = false;
    nextTick(() => sidebar.value?.focusFilter());
  }
}

async function selectFile(entry: { path: string; relative?: string; section?: string }) {
  activeFilePath.value = entry.path;
  activeSection.value = entry.section ?? "";
  viewMode.value = "outline";
  changeSpecsMode.value = false;
  specRequirementsMode.value = false;
  if (entry.section === "changes" && entry.relative) {
    activeChangeFolder.value = changeFolderOf(entry.relative);
  }
  try {
    const content = await invoke<string>("read_file_content", { path: entry.path });
    activeFileContent.value = content;
    extractQuestions(content);
    if (entry.section === "specs") {
      showSpecSection(defaultSpecSection(parseSpec(content)));
    }
  } catch (err) {
    setError("Error reading file: " + (err as Error).message);
  }
}

async function updateContent(newContent: string) {
  activeFileContent.value = newContent;
  extractQuestions(newContent);
  try {
    await invoke("save_file_content", { path: activeFilePath.value, content: newContent });
  } catch (err) {
    setError("Error saving file: " + (err as Error).message);
  }
}

function extractQuestions(content: string) {
  openQuestionsText.value = parseOpenQuestions(content);
}

const activeSpecFile = computed(() => {
  if (!changeSpecsMode.value || !selectedRequirement.value) return null;
  return changeSpecsFiles.value.find((c) => c.capability === selectedRequirement.value!.capability) ?? null;
});

const displayPath = computed(() => (changeSpecsMode.value ? activeSpecFile.value?.path ?? "" : activeFilePath.value));

const displayOpenQuestions = computed(() =>
  changeSpecsMode.value ? parseOpenQuestions(activeSpecFile.value?.content ?? "") : openQuestionsText.value
);

async function saveQuestions(newQuestions: string) {
  if (changeSpecsMode.value && activeSpecFile.value) {
    const file = activeSpecFile.value;
    const content = withOpenQuestions(file.content, newQuestions);
    file.content = content;
    try {
      await invoke("save_file_content", { path: file.path, content });
    } catch (err) {
      setError("Error saving file: " + (err as Error).message);
    }
    return;
  }
  updateContent(withOpenQuestions(activeFileContent.value, newQuestions));
}

function onKeyDown(e: KeyboardEvent) {
  const mod = e.metaKey || e.ctrlKey;
  if (mod && (e.key === "f" || e.key === "F")) {
    e.preventDefault();
    sidebar.value?.focusFilter(true);
  }
}

let fsChangeTimer: ReturnType<typeof setTimeout> | undefined;

function scheduleReload() {
  clearTimeout(fsChangeTimer);
  fsChangeTimer = setTimeout(loadFolder, 300);
}

onMounted(async () => {
  unlisten.value = await listen("fs-change", scheduleReload);
  window.addEventListener("keydown", onKeyDown);
});

onUnmounted(() => {
  clearTimeout(fsChangeTimer);
  if (unlisten.value) unlisten.value();
  window.removeEventListener("keydown", onKeyDown);
});
</script>

<template>
  <ProjectHome
    v-if="!rootPath"
    @openProject="openProject"
    @pickFolder="pickRoot"
  />
  <div v-else class="flex h-screen bg-slate-950 text-slate-100 font-sans">
    <FileSidebar
      ref="sidebar"
      :rootPath="rootPath"
      :specs="specs"
      :changes="changes"
      :activeFilePath="activeFilePath"
      :activeChangeFolder="activeChangeFolder"
      @goHome="goHome"
      @openProject="openProject"
      @pickFolder="pickRoot"
      @selectChange="selectChangeFolder"
      @selectFile="selectFile"
      @openSettings="settingsOpen = true"
    />

    <main class="flex-1 overflow-hidden flex flex-col">
      <div
        v-if="errorMsg"
        class="mx-6 mt-6 mb-2 p-3 rounded border border-red-800 bg-red-950/40 text-red-300 text-xs font-mono"
      >
        ⚠️ {{ errorMsg }}
      </div>
      <div v-if="loading" class="mx-6 mt-6 mb-2 text-xs font-mono text-slate-500">Loading…</div>

      <div
        v-if="activeFilePath || (changeSpecsMode && activeChangeGroup)"
        class="sticky top-0 z-20 -mx-0 px-6 py-3 bg-slate-950/95 backdrop-blur border-b border-slate-800"
      >
        <div class="max-w-4xl">
          <div class="flex items-baseline gap-2">
            <button
              v-if="activeSection === 'changes' && activeChangeGroup"
              @click="openDeleteChangeModal(activeChangeGroup.folder)"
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
                @click="tab.kind === 'specs' ? openChangeSpecs(activeChangeGroup.folder) : selectFile({ path: tab.path, relative: tab.relative, section: 'changes' })"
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
                @click="showSpecSection('purpose')"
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
                @click="showSpecSection('requirements')"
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
                @click="showSpecSection('scenarios')"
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
                @click="showSpecSection('limitations')"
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
                @click="showSpecSection('nonGoals')"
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
                @click="onOpenQuestionsClick"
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

      <div class="flex-1 min-h-0 flex overflow-hidden">
        <div
          v-if="activeSection === 'specs' && viewMode === 'outline'"
          class="flex-1 min-h-0 overflow-y-auto px-6 py-6 max-w-4xl"
        >
          <MarkdownSection
            v-if="specViewSection === 'purpose' && outlineParsed?.purpose"
            title="🎯 Purpose"
            :text="outlineParsed.purpose"
          />
          <RequirementDetail
            v-else-if="specViewSection === 'requirements'"
            :requirement="selectedRequirementData"
          />
          <ScenarioCards
            v-else-if="specViewSection === 'scenarios' && outlineParsed?.topScenarios.length"
            :scenarios="outlineParsed.topScenarios"
          />
          <MarkdownSection
            v-else-if="specViewSection === 'limitations' && outlineParsed?.limitations"
            title="⚠️ Known Limitations"
            accent="text-amber-400"
            :text="outlineParsed.limitations"
          />
          <MarkdownSection
            v-else-if="specViewSection === 'nonGoals' && outlineParsed?.nonGoals"
            title="🚫 Non-Goals"
            accent="text-slate-400"
            :text="outlineParsed.nonGoals"
          />
          <OpenQuestions
            v-else-if="specViewSection === 'openQuestions'"
            :questionsText="openQuestionsText"
            @saveQuestions="saveQuestions"
          />
        </div>

        <div
          v-else-if="changeSpecsMode && showOpenQuestionsOnly"
          class="flex-1 min-h-0 overflow-y-auto px-6 py-6 max-w-4xl"
        >
          <OpenQuestions :questionsText="displayOpenQuestions" @saveQuestions="saveQuestions" />
        </div>

        <div v-else-if="changeSpecsMode" class="flex-1 min-h-0 overflow-y-auto px-6 py-6 max-w-4xl space-y-6">
          <MarkdownSection v-if="specBrowserOverview?.purpose" title="🎯 Purpose" :text="specBrowserOverview.purpose" />
          <RequirementDetail :requirement="selectedRequirementData" />
          <ScenarioCards
            v-if="specBrowserOverview?.topScenarios.length"
            :scenarios="specBrowserOverview.topScenarios"
          />
          <MarkdownSection
            v-if="specBrowserOverview?.limitations"
            title="⚠️ Known Limitations"
            accent="text-amber-400"
            :text="specBrowserOverview.limitations"
          />
          <MarkdownSection
            v-if="specBrowserOverview?.nonGoals"
            title="🚫 Non-Goals"
            accent="text-slate-400"
            :text="specBrowserOverview.nonGoals"
          />
        </div>

        <div
          v-else-if="activeFileContent && showOpenQuestionsOnly"
          class="flex-1 min-h-0 overflow-y-auto px-6 py-6 max-w-4xl"
        >
          <OpenQuestions :questionsText="openQuestionsText" @saveQuestions="saveQuestions" />
        </div>

        <div v-else-if="activeFileContent" class="flex-1 min-h-0 overflow-y-auto px-6 py-6 max-w-4xl">
          <TaskList :rawContent="activeFileContent" @updateContent="updateContent" />

          <div class="mt-8">
            <SpecDetail :content="activeFileContent" />
          </div>
        </div>

        <ChangeRequirementsSidebar
          v-if="requirementsMode && !showOpenQuestionsOnly"
          :capabilities="specBrowserCapabilities"
          :selected="selectedRequirement"
          @select="selectRequirement"
        />
      </div>
    </main>

    <SettingsModal
      v-if="settingsOpen"
      :projectPath="rootPath"
      @close="settingsOpen = false"
      @unlinked="goHome"
    />
    <DeleteChangeModal
      v-if="deleteChangeTarget"
      :root="rootPath"
      :folder="deleteChangeTarget.folder"
      :label="deleteChangeTarget.label"
      @close="deleteChangeTarget = null"
      @deleted="onChangeDeleted"
    />
  </div>
</template>
