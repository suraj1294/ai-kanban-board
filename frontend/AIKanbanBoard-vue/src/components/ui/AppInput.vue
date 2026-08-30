<script setup lang="ts">
import { cn } from '@/utils/constants'

// Reusable labeled input, textarea, select, and filter select.

// ── Input ──────────────────────────────────────────────────
</script>

<script lang="ts">
// We define components via separate script blocks so each can have its own props.

import { defineComponent, h, type PropType } from 'vue'

export const AppInput = defineComponent({
  name: 'AppInput',
  props: {
    id: { type: String, default: '' },
    label: { type: String, default: '' },
    type: { type: String, default: 'text' },
    modelValue: { type: String, default: '' },
    placeholder: { type: String, default: '' },
    autocomplete: { type: String, default: '' },
    required: { type: Boolean, default: false },
    autoFocus: { type: Boolean, default: false },
    class: { type: String, default: '' },
  },
  emits: ['update:modelValue'],
  setup(props, { emit, slots }) {
    return () =>
      h('div', { class: props.class }, [
        props.label
          ? h(
              'label',
              {
                class: 'mb-1.5 block text-xs font-medium text-muted',
                for: props.id || undefined,
              },
              props.label,
            )
          : null,
        h('input', {
          id: props.id || undefined,
          type: props.type,
          value: props.modelValue,
          placeholder: props.placeholder,
          autocomplete: props.autocomplete || undefined,
          required: props.required || undefined,
          autofocus: props.autoFocus || undefined,
          class: cn('input-base rounded-full'),
          onInput: (e: Event) =>
            emit('update:modelValue', (e.target as HTMLInputElement).value),
        }),
        slots.default?.(),
      ])
  },
})

export const AppTextarea = defineComponent({
  name: 'AppTextarea',
  props: {
    label: { type: String, default: '' },
    rows: { type: Number, default: 4 },
    modelValue: { type: String, default: '' },
    placeholder: { type: String, default: '' },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    return () =>
      h('div', [
        props.label
          ? h(
              'label',
              { class: 'mb-1.5 block text-xs font-medium text-muted' },
              props.label,
            )
          : null,
        h('textarea', {
          rows: props.rows,
          value: props.modelValue,
          placeholder: props.placeholder,
          class: cn('input-base rounded-2xl resize-none'),
          onInput: (e: Event) =>
            emit('update:modelValue', (e.target as HTMLTextAreaElement).value),
        }),
      ])
  },
})

export const AppSelect = defineComponent({
  name: 'AppSelect',
  props: {
    label: { type: String, default: '' },
    modelValue: { type: String, default: '' },
  },
  emits: ['update:modelValue'],
  setup(props, { emit, slots }) {
    return () =>
      h('div', [
        props.label
          ? h(
              'label',
              { class: 'mb-1.5 block text-xs font-medium text-muted' },
              props.label,
            )
          : null,
        h(
          'select',
          {
            value: props.modelValue,
            class: cn(
              'input-base cursor-pointer rounded-full appearance-none pr-8',
              "bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%239a9aae' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")] bg-[length:12px] bg-[right_0.75rem_center] bg-no-repeat",
            ),
            onChange: (e: Event) =>
              emit('update:modelValue', (e.target as HTMLSelectElement).value),
          },
          slots.default?.(),
        ),
      ])
  },
})

export const FilterSelect = defineComponent({
  name: 'FilterSelect',
  props: {
    modelValue: { type: String, default: '' },
  },
  emits: ['update:modelValue'],
  setup(props, { emit, slots }) {
    return () =>
      h(
        'select',
        {
          value: props.modelValue,
          class:
            'h-9 cursor-pointer rounded-full border border-line bg-surface px-4 pr-8 text-xs font-medium text-muted shadow-[var(--shadow-card)] outline-none transition-all duration-200 focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15 appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'10\' height=\'10\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%239a9aae\' stroke-width=\'2\'%3E%3Cpath d=\'m6 9 6 6 6-6\'/%3E%3C/svg%3E")] bg-[length:10px] bg-[right_0.55rem_center] bg-no-repeat',
          onChange: (e: Event) =>
            emit('update:modelValue', (e.target as HTMLSelectElement).value),
        },
        slots.default?.(),
      )
  },
})
</script>
