import { describe, expect, it } from 'vitest'
import { getPrimaryNickname, hasAnyContact } from '../player'
import {
  DEFAULT_RANK_SET,
  formatRankRange,
  getPodiumBgClass,
  getPodiumBorderClass,
  getPodiumTier,
  getPodiumTierForRange,
  parseRankOrder
} from '../rank'
import type { Player } from '../../types'

describe('player utils', () => {
  it('returns primary nickname with safe fallback', () => {
    expect(getPrimaryNickname(null)).toBe('')
    expect(getPrimaryNickname({ osuUid: 1001, nicknames: ['Alice', 'Bob'], primaryNickIndex: 1 })).toBe('Bob')
    expect(getPrimaryNickname({ osuUid: 1001, nicknames: ['Alice'], primaryNickIndex: 5 })).toBe('Alice')
    expect(getPrimaryNickname({ osuUid: 1001, nicknames: [], primaryNickIndex: 0 })).toBe('#1001')
  })

  it('detects whether player has any contact', () => {
    const base: Player = {
      osuUid: 1,
      nicknames: [],
      primaryNickIndex: 0,
      contacts: { qq: [], bili: [], discord: [], twitter: [] },
      records: [],
      createdAt: 1,
      updatedAt: 1
    }
    expect(hasAnyContact(null)).toBe(false)
    expect(hasAnyContact(base)).toBe(false)
    expect(hasAnyContact({ ...base, contacts: { ...base.contacts, discord: ['user#1234'] } })).toBe(true)
  })
})

describe('rank utils', () => {
  it('uses expected default rank set matching single-elimination brackets', () => {
    expect(DEFAULT_RANK_SET.map(formatRankRange)).toEqual(['#1', '#2', '#3~#4', '#5~#8', '#9~#16'])
  })

  it('parses rank numbers and resolves podium tiers', () => {
    expect(parseRankOrder('#1')).toBe(1)
    expect(parseRankOrder('#5~#8')).toBe(5)
    expect(parseRankOrder('')).toBe(Infinity)

    expect(getPodiumTier('#1')).toBe('gold')
    expect(getPodiumTier('#2')).toBe('silver')
    expect(getPodiumTier('#3')).toBe('bronze')
    expect(getPodiumTier('#3~#4')).toBeNull()

    expect(getPodiumTierForRange({ l: 1, r: 1 })).toBe('gold')
    expect(getPodiumTierForRange({ l: 3, r: 4 })).toBeNull()

    expect(getPodiumBgClass('#1')).toBe('podium-bg--gold')
    expect(getPodiumBgClass('#4')).toBe('')
    expect(getPodiumBorderClass('#2')).toBe('podium-border-l--silver')
  })
})
