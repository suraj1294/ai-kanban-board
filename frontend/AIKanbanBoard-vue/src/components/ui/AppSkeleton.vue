<script setup lang="ts">
import { cn } from '@/utils/constants'

// ── Skeleton ───────────────────────────────────────────────
</script>

<script lang="ts">
import { defineComponent, h } from 'vue'

export const AppSkeleton = defineComponent({
  name: 'AppSkeleton',
  props: {
    class: { type: String, default: '' },
  },
  setup(props, { slots }) {
    return () =>
      h(
        'div',
        { class: cn('skeleton rounded-xl', props.class) },
        slots.default?.(),
      )
  },
})

export const ColumnSkeleton = defineComponent({
  name: 'ColumnSkeleton',
  setup() {
    return () =>
      h('div', { class: 'flex h-full w-[330px] shrink-0 flex-col gap-2.5 rounded-2xl bg-[rgba(244,63,94,0.06)] p-2.5' }, [
        h('div', { class: 'flex items-center gap-2 px-1.5 pt-1' }, [
          h('span', { class: 'h-2.5 w-2.5 rounded-full bg-[#f43f5e]' }),
          h('div', { class: 'skeleton h-5 w-20 rounded-lg' }),
        ]),
        h('div', { class: 'flex flex-col gap-2.5 px-0.5' }, [
          h('div', { class: 'skeleton h-24 w-full rounded-2xl' }),
          h('div', { class: 'skeleton h-20 w-full rounded-2xl' }),
          h('div', { class: 'skeleton h-16 w-full rounded-2xl' }),
        ]),
      ])
  },
})
</script>
