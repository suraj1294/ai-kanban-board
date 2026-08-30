<script setup lang="ts">
withDefaults(
  defineProps<{
    id?: string
    label: string
    type?: string
    modelValue: string
    placeholder?: string
    autocomplete?: string
    required?: boolean
    minlength?: string | number
  }>(),
  {
    id: undefined,
    type: 'text',
    placeholder: '',
    autocomplete: undefined,
    required: false,
    minlength: undefined,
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
      :id="id"
      class="input-base rounded-full"
      :type="type"
      :value="modelValue"
      :autocomplete="autocomplete"
      :placeholder="placeholder"
      :required="required"
      :minlength="minlength"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    >
  </label>
</template>
