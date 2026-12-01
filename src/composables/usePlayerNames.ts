import { ref } from 'vue'
import { playersRepo } from '../db'
import { getPrimaryNickname } from '../utils/player'

export function usePlayerNames() {
  const playerNameMap = ref<Map<number, string>>(new Map())

  function playerName(uid: number | string): string {
    return playerNameMap.value.get(Number(uid)) || '#' + uid
  }

  async function loadPlayerNames() {
    const all = await playersRepo.getAll()
    const map = new Map<number, string>()
    for (const p of all) {
      map.set(p.osuUid, getPrimaryNickname(p))
    }
    playerNameMap.value = map
  }

  return { playerNameMap, playerName, loadPlayerNames }
}
