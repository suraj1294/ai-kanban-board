<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    modelValue: string
    placeholder?: string
    rows?: number
  }>(),
  {
    placeholder: '',
    rows: 3,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <label class="block">
    <span class="mb-1.5 block text-xs font-medium text-muted">{{ label }}</span>
    <textarea
      class="input-base resize-none rounded-2xl"
      :value="modelValue"
      :placeholder="placeholder"
      :rows="rows"
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
    />
  </label>
</template>
