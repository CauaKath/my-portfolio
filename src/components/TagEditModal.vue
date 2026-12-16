<template>
  <Teleport to="body">
    <Transition name="tag-modal">
      <div v-if="open" class="tag-modal-backdrop" @mousedown.self="dismiss">
        <div class="tag-modal-dialog" role="dialog" aria-modal="true" :aria-labelledby="titleId">
          <header class="tag-modal-header">
            <h2 :id="titleId" class="tag-modal-title">{{ title }}</h2>

            <AppButton class="tag-modal-close" variant="text" size="sm" :icon="xIcon" :label="t('common.close')" :disabled="busy" @click="dismiss" />
          </header>

          <div class="tag-modal-body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="tag-modal-footer">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script lang="ts">
// Module scope, so every instance gets its own id for aria-labelledby.
let nextId = 0
</script>

<script setup lang="ts">
import { watch, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'

import AppButton from '@/components/AppButton.vue'
import xIcon from '@/assets/icons/x.svg'

// A dialog shell for the tag edit form: title bar with a close button, a body
// and an optional `footer` slot for the actions. The parent owns the state
// (v-model:open) and renders the form in the default slot, which is only mounted while
// open, so the form starts fresh on every opening. While `busy` it cannot be
// dismissed, so a save in flight is not abandoned.
const open = defineModel<boolean>('open', { default: false })

const props = withDefaults(defineProps<{ title: string; busy?: boolean }>(), { busy: false })

const emit = defineEmits<{ cancel: [] }>()

const { t } = useI18n()

const titleId = `tag-modal-title-${nextId++}`

let previousOverflow = ''
let locked = false

function dismiss() {
  if (props.busy) return

  open.value = false
  emit('cancel')
}

function onWindowKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') dismiss()
}

function lock() {
  if (locked) return

  locked = true
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  window.addEventListener('keydown', onWindowKeydown)
}

function unlock() {
  if (!locked) return

  locked = false
  document.body.style.overflow = previousOverflow
  window.removeEventListener('keydown', onWindowKeydown)
}

watch(open, (isOpen) => (isOpen ? lock() : unlock()), { immediate: true })

onBeforeUnmount(unlock)
</script>

<style lang="scss" scoped>
.tag-modal-backdrop {
  @apply fixed inset-0 z-[100] flex items-center justify-center p-4 bg-primary-default/50;

  .tag-modal-dialog {
    @apply w-full max-w-[460px] max-h-full bg-white rounded-lg shadow-lg flex flex-col overflow-hidden;

    .tag-modal-header {
      @apply flex items-center justify-between gap-4 pl-6 pr-4 py-3 border-b border-slate-200 bg-slate-100;

      .tag-modal-title {
        @apply text-lg font-bold text-slate-800;
      }
    }

    .tag-modal-body {
      @apply p-6 overflow-y-auto;
    }

    .tag-modal-footer {
      @apply flex justify-end gap-2 px-6 py-4 border-t border-slate-200 bg-slate-100;
    }
  }
}

.tag-modal-enter-active, .tag-modal-leave-active {
  transition: opacity 0.15s ease;

  .tag-modal-dialog {
    transition: transform 0.15s ease;
  }
}

.tag-modal-enter-from, .tag-modal-leave-to {
  opacity: 0;

  .tag-modal-dialog {
    transform: scale(0.96);
  }
}

@media (prefers-reduced-motion: reduce) {
  .tag-modal-enter-active, .tag-modal-leave-active, .tag-modal-enter-active .tag-modal-dialog, .tag-modal-leave-active .tag-modal-dialog {
    transition: none;
  }
}
</style>
