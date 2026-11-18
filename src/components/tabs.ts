import { ref } from 'vue'

export type TabId = 'battle' | 'items' | 'shop' | 'upgrade' | 'stage' | 'dex' | 'settings'

export const TABS: { id: TabId; label: string }[] = [
  { id: 'battle', label: '전투' },
  { id: 'items', label: '도구' },
  { id: 'shop', label: '도구상점' },
  { id: 'upgrade', label: '강화상점' },
  { id: 'stage', label: '스테이지' },
  { id: 'dex', label: '도감' },
  { id: 'settings', label: '설정' },
]

/** 지금 보고 있는 하단 탭 (다른 화면에서 탭을 바꿀 때도 씀) */
export const activeTab = ref<TabId>('battle')
