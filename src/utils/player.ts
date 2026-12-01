import type { ContactType, Player } from '../types'

export interface ContactFieldMeta {
  type: ContactType
  label: string
  editorLabel: string
  icon: string
}

export const CONTACT_FIELDS: ContactFieldMeta[] = [
  { type: 'qq', label: 'QQ', editorLabel: 'QQ号', icon: 'qq' },
  { type: 'bili', label: 'B站', editorLabel: 'B站UID', icon: 'tv' },
  { type: 'discord', label: 'Discord', editorLabel: 'Discord', icon: 'discord' },
  { type: 'twitter', label: 'Twitter', editorLabel: '推特', icon: 'twitter' }
]

/** 获取玩家主显示昵称（越界或缺失时自动回退） */
export function getPrimaryNickname(
  player: Pick<Player, 'osuUid' | 'nicknames' | 'primaryNickIndex'> | null | undefined
): string {
  if (!player) return ''
  return player.nicknames?.[player.primaryNickIndex ?? 0] || player.nicknames?.[0] || '#' + player.osuUid
}

export function hasAnyContact(player: Player | null | undefined): boolean {
  const c = player?.contacts
  if (!c) return false
  return !!(c.qq?.length || c.bili?.length || c.discord?.length || c.twitter?.length)
}
