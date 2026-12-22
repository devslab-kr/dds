<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ChoiceOption } from './choice-types'

const props = defineProps<{ icon: NonNullable<ChoiceOption['icon']>; label: string }>()
const initial = computed(() => Array.from(props.icon.fallback?.trim() || props.label.trim())[0])
const failed = ref(false)
watch(() => props.icon.src, () => { failed.value = false })
</script>
<template>
  <span class="dds-choice-icon" aria-hidden="true">{{ initial }}<img
    v-if="icon.src && !failed"
    :key="icon.src"
    alt=""
    :src="icon.src"
    referrerpolicy="no-referrer"
    @error="failed = true"
  /></span>
</template>
