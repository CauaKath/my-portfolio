<template>
  <div class="tags-page">
    <PageTopbar />

    <div class="tags-body">
    <div class="tags-card">
      <header class="page-header">
        <div class="title-group">
          <span class="title-icon" :style="iconStyle" aria-hidden="true"></span>
          <h1>{{ t('tags.title') }}</h1>
        </div>

        <AppButton v-if="!creating" class="new-tag" variant="filled" :icon="plusIcon" @click="startCreating">{{ t('tags.new') }}</AppButton>
      </header>

      <div class="page-content">
      <p v-if="error" class="page-error">{{ error }}</p>

      <div v-if="creating" class="create-box">
        <TagForm :submit-label="t('tags.create')" :busy="busy" :server-error="formError" @submit="create" @cancel="creating = false" />
      </div>

      <p v-if="loading" class="status">{{ t('common.loading') }}</p>
      <p v-else-if="!tags.length" class="status">{{ t('tags.empty') }}</p>

      <ul v-else class="tag-list">
        <li v-for="tag of tags" :key="tag.id" class="tag-row">
          <TagChip :tag="tag" />
          <span class="description">{{ tag.description ?? '' }}</span>
          <span class="count">{{ t('tags.count', tag.post_count) }}</span>

          <div class="row-actions">
            <AppButton class="edit-tag" variant="text" :icon="editIcon" :label="t('tags.editTag', { name: tag.name })" :disabled="busy" @click="startEditing(tag)" />
            <AppButton class="delete-tag" variant="text" danger :icon="trashIcon" :label="t('tags.deleteTag', { name: tag.name })" :disabled="busy" @click="remove(tag)" />
          </div>
        </li>
      </ul>
      </div>
    </div>
    </div>

    <TagEditModal v-model:open="editOpen" :title="t('tags.editTitle')" :busy="busy" @cancel="formError = ''">
      <TagForm
        v-if="editing"
        form-id="tag-edit-form"
        :show-actions="false"
        :initial="{ name: editing.name, description: editing.description, color: editing.color }"
        :busy="busy"
        :server-error="formError"
        @submit="(input) => save(editing!.id, input)"
      />

      <template #footer>
        <AppButton class="tag-cancel" variant="outlined" :disabled="busy" @click="editOpen = false">{{ t('common.cancel') }}</AppButton>
        <AppButton class="tag-submit" variant="filled" type="submit" form="tag-edit-form" :icon="checkIcon" :disabled="busy">{{ t('common.save') }}</AppButton>
      </template>
    </TagEditModal>

    <ConfirmModal
      v-model:open="deleteOpen"
      :title="t('tags.deleteTitle')"
      :busy="deleteBusy"
      :error="deleteError"
      @confirm="confirmDelete"
    >
      <template v-if="deleting">
        <i18n-t keypath="tags.deletePrompt" tag="span">
          <template #name><strong>{{ deleting.name }}</strong></template>
        </i18n-t>
        {{ usageText(deleting) }}
      </template>
    </ConfirmModal>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

import AppButton from '@/components/AppButton.vue'
import PageTopbar from '@/components/PageTopbar.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'
import TagChip from '@/components/TagChip.vue'
import TagEditModal from '@/components/TagEditModal.vue'
import TagForm from '@/components/TagForm.vue'
import { DEFAULT_TAG_COLOR } from '@/lib/tag'
import { tagBackgroundColor, tagTextColor } from '@/lib/tagColor'
import { listTagsWithCount, createTag, updateTag, deleteTag } from '@/services/tags'
import checkIcon from '@/assets/icons/check.svg'
import plusIcon from '@/assets/icons/plus.svg'
import editIcon from '@/assets/icons/edit.svg'
import trashIcon from '@/assets/icons/trash.svg'
import type { ITagInput, ITagWithCount } from '@/interfaces/tag'

const { t } = useI18n()

// Same color logic as the tag chips, on the default tag color.
const iconStyle = {
  '--icon-color': tagTextColor(DEFAULT_TAG_COLOR),
  '--icon-bg': tagBackgroundColor(DEFAULT_TAG_COLOR),
}

const tags = ref<ITagWithCount[]>([])
const loading = ref(true)
const busy = ref(false)
const error = ref('')
const formError = ref('')
const creating = ref(false)
// `editing` is kept after the modal closes so the form does not blank out
// during the fade-out; `editOpen` is what actually shows it.
const editing = ref<ITagWithCount | null>(null)
const editOpen = ref(false)
// `deleting` is kept after the modal closes so its text does not blank out
// during the fade-out; `deleteOpen` is what actually shows it.
const deleting = ref<ITagWithCount | null>(null)
const deleteOpen = ref(false)
const deleteBusy = ref(false)
const deleteError = ref('')

async function load() {
  try {
    tags.value = await listTagsWithCount()
  } catch (err) {
    error.value = err instanceof Error ? err.message : t('tags.loadFailed')
  } finally {
    loading.value = false
  }
}

onMounted(load)

function startCreating() {
  formError.value = ''
  creating.value = true
}

function startEditing(tag: ITagWithCount) {
  formError.value = ''
  creating.value = false
  editing.value = tag
  editOpen.value = true
}

// Runs a write, then refreshes the list (which also refreshes post counts).
// A failure stays on the open form so the input is not lost.
async function run(action: () => Promise<void>, onDone: () => void) {
  busy.value = true
  formError.value = ''
  error.value = ''

  try {
    await action()
    await load()
    onDone()
  } catch (err) {
    formError.value = err instanceof Error ? err.message : t('tags.failed')
  } finally {
    busy.value = false
  }
}

function create(input: ITagInput) {
  return run(() => createTag(input).then(() => undefined), () => { creating.value = false })
}

function save(id: string, input: ITagInput) {
  return run(() => updateTag(id, input).then(() => undefined), () => { editOpen.value = false })
}

function usageText(tag: ITagWithCount) {
  if (!tag.post_count) return t('tags.unused')

  return t('tags.usage', tag.post_count)
}

// Opens the confirmation; nothing is deleted until the modal's Delete is pressed.
function remove(tag: ITagWithCount) {
  deleteError.value = ''
  deleting.value = tag
  deleteOpen.value = true
}

// A failure keeps the modal open and shows the error in it, instead of
// closing it and leaving the message somewhere the user may not look.
async function confirmDelete() {
  const tag = deleting.value

  if (!tag) return

  deleteBusy.value = true
  deleteError.value = ''

  try {
    await deleteTag(tag.id)
    await load()
    deleteOpen.value = false
  } catch (err) {
    deleteError.value = err instanceof Error ? err.message : t('tags.deleteFailed')
  } finally {
    deleteBusy.value = false
  }
}
</script>

<style lang="scss" scoped>
.tags-page {
  @apply bg-background min-h-[calc(100vh-100px-60px)];

  .tags-body {
    @apply py-8 px-4 flex justify-center;
  }

  .tags-card {
    @apply w-full max-w-content h-fit bg-white rounded-lg shadow-lg overflow-hidden flex flex-col;

    .page-header {
      @apply flex items-center justify-between gap-4 px-8 py-5 bg-slate-100 border-b border-slate-200;

      .title-group {
        @apply flex items-center gap-3;

        // Square badge like the tag chips: the color is the icon, a soft
        // tint of it is the background.
        .title-icon {
          @apply w-10 h-10 rounded-[6px] relative;
          background-color: var(--icon-bg);

          &::after {
            content: '';
            @apply absolute inset-0 m-auto w-5 h-5;
            background-color: var(--icon-color);
            mask: url('@/assets/icons/tag.svg') center / contain no-repeat;
            -webkit-mask: url('@/assets/icons/tag.svg') center / contain no-repeat;
          }
        }

        h1 {
          @apply text-2xl font-bold text-slate-800;
        }
      }

      // Same look as the blog's "new post" button.
      .new-tag {
        --btn-color: theme('colors.primary.default');
        @apply font-sans font-medium normal-case tracking-normal text-sm;
      }
    }

    .page-content {
      @apply p-8 flex flex-col gap-6;
    }

    .page-error {
      @apply text-sm text-red-600;
    }

    .create-box {
      @apply border border-slate-200 rounded-md p-4;
    }

    .status {
      @apply text-sm text-slate-500;
    }

    .tag-list {
      @apply flex flex-col divide-y divide-slate-200;

      .tag-row {
        @apply flex items-center gap-4 py-3;

        .description {
          @apply flex-1 min-w-0 truncate text-sm text-slate-500;
        }

        .count {
          @apply shrink-0 font-mono text-xs text-slate-400;
        }

        .row-actions {
          @apply flex shrink-0 gap-1;
        }
      }
    }
  }
}
</style>
