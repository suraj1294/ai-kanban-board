<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    modelValue: string
    placeholder?: string
    autofocus?: boolean
  }>(),
  {
    placeholder: '',
    autofocus: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <label class="block">
    <span class="mb-1.5 block text-xs font-medium text-muted">{{ label }}</span>
    <input
      class="input-base rounded-full"
      :value="modelValue"
      :placeholder="placeholder"
      :autofocus="autofocus"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    >
  </label>
</template>
