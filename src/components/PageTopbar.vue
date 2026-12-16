<template>
  <div class="topbar">
    <div class="topbar-inner">
      <RouterLink class="back-link" to="/blog">{{ t('common.back') }}</RouterLink>

      <div v-if="$slots.default" class="actions">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

// The bar pinned under the navbar on the blog's admin pages: the way back on
// the left, the page's actions (default slot) on the right.
const { t } = useI18n()
</script>

<style lang="scss" scoped>
.topbar {
  @apply sticky top-[100px] z-10 bg-white border-b-[1px] border-light_border;

  .topbar-inner {
    @apply max-w-content-padded mx-auto px-4 py-3 flex items-center justify-between gap-4;
  }

  .back-link {
    @apply font-mono text-sm font-bold text-slate-800;
  }

  .actions {
    @apply flex gap-2;
  }
}

// The navbar is 60px tall on small screens, so the sticky bar sits lower.
@media screen and (max-width: 780px) {
  .topbar {
    @apply top-[60px];
  }
}
</style>
