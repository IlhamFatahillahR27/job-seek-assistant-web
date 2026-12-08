<script setup lang="ts">
import type { ApplicationStatus, JobPlatform } from '../../../shared/types/application'
import {
  getPlatformBadgeClasses,
  getStatusBadgeClasses,
} from '~/utils/applicationPresentation'

const props = defineProps<{
  kind: 'status' | 'platform'
  value: ApplicationStatus | JobPlatform
}>()

const { t } = useI18n()

const badgeClass = computed(() => {
  if (props.kind === 'status') {
    return `border ${getStatusBadgeClasses(props.value as ApplicationStatus)}`
  }
  return getPlatformBadgeClasses(props.value as JobPlatform)
})

const label = computed(() => {
  if (props.kind === 'status') {
    return t(`dashboard.status.${props.value}`)
  }
  return t(`dashboard.platform.${props.value}`)
})
</script>

<template>
  <span
    class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap"
    :class="badgeClass"
  >
    {{ label }}
  </span>
</template>
