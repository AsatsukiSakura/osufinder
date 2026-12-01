import type { RankSetItem } from '../types'

export type PodiumTier = 'gold' | 'silver' | 'bronze'

/** 默认名次区间：1, 2, 3~4, 5~8, 9~16 */
export const DEFAULT_RANK_SET: RankSetItem[] = [
  { l: 1, r: 1 },
  { l: 2, r: 2 },
  { l: 3, r: 4 },
  { l: 5, r: 8 },
  { l: 9, r: 16 }
]

export function formatRankRange(item: RankSetItem): string {
  return item.l === item.r ? `#${item.l}` : `#${item.l}~#${item.r}`
}

export function parseRankOrder(rank: string | undefined): number {
  const m = rank?.match(/^#(\d+)/)
  return m ? parseInt(m[1], 10) : Infinity
}

export function getPodiumTier(rank: string | undefined): PodiumTier | null {
  if (rank === '#1') return 'gold'
  if (rank === '#2') return 'silver'
  if (rank === '#3') return 'bronze'
  return null
}

export function getPodiumTierForRange(item: RankSetItem): PodiumTier | null {
  if (item.l === 1 && item.r === 1) return 'gold'
  if (item.l === 2 && item.r === 2) return 'silver'
  if (item.l === 3 && item.r === 3) return 'bronze'
  return null
}

export function getPodiumBgClass(rank: string | undefined): string {
  const tier = getPodiumTier(rank)
  return tier ? `podium-bg--${tier}` : ''
}

export function getPodiumBorderClass(rank: string | undefined): string {
  const tier = getPodiumTier(rank)
  return tier ? `podium-border-l--${tier}` : ''
}
