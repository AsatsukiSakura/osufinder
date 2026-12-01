import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  db,
  importBackup,
  mergeTeams,
  normalizeContacts,
  normalizeRecords,
  normalizeTeams,
  playersRepo,
  tournamentRepo
} from '../index'
import type { ExportData } from '../../types'

describe('db normalizers and mergeTeams', () => {
  it('normalizes contacts, records, and teams safely', () => {
    expect(normalizeContacts({ qq: [' 123 ', '123', ''], bili: null as unknown as string[] })).toEqual({
      qq: ['123'],
      bili: [],
      discord: [],
      twitter: []
    })

    const records = normalizeRecords([
      { id: 10, text: '  good  ', level: 'green' },
      { text: '   ', level: 'red' },
      { text: 'warn', level: 'invalid' }
    ])
    expect(records).toHaveLength(2)
    expect(records[0]).toEqual({ id: 10, text: 'good', level: 'green' })
    expect(records[1].text).toBe('warn')
    expect(records[1].level).toBe('green')

    const teams = normalizeTeams([
      { _id: 'dup', name: 'Team A', members: [101, '101', { osuUid: 102 }, -5], rank: ' #1 ' },
      { _id: 'dup', name: 'Team B', members: [103], rank: '' },
      { name: '   ', members: [104] }
    ])
    expect(teams).toHaveLength(2)
    expect(teams[0]).toEqual({ _id: 'dup', name: 'Team A', members: [101, 102], rank: '#1' })
    expect(teams[1]._id).not.toBe('dup')
    expect(teams[1].members).toEqual([103])
  })

  it('merges teams by _id or case-insensitive name without losing members', () => {
    const merged = mergeTeams(
      [{ _id: 't1', name: 'Alpha', members: [1, 2], rank: '' }],
      [
        { _id: 'other', name: 'alpha', members: [2, 3], rank: '#1' },
        { _id: 't2', name: 'Beta', members: [4], rank: '#2' }
      ]
    )
    expect(merged).toEqual([
      { _id: 't1', name: 'Alpha', members: [1, 2, 3], rank: '#1' },
      { _id: 't2', name: 'Beta', members: [4], rank: '#2' }
    ])
  })
})

describe('IndexedDB repositories and transactional imports', () => {
  beforeEach(async () => {
    await db.players.clear()
    await db.tournaments.clear()
  })

  it('clamps primaryNickIndex on create and update', async () => {
    await playersRepo.create({
      osuUid: 1001,
      nicknames: ['Alpha', 'Beta', 'Alpha'],
      primaryNickIndex: 99
    })
    let player = await playersRepo.getByOsuUid(1001)
    expect(player?.nicknames).toEqual(['Alpha', 'Beta'])
    expect(player?.primaryNickIndex).toBe(1)

    await playersRepo.update(1001, { nicknames: ['OnlyOne'] })
    player = await playersRepo.getByOsuUid(1001)
    expect(player?.primaryNickIndex).toBe(0)
  })

  it('imports players with legacy primaryNickname, string UID, and deduplication', async () => {
    await playersRepo.create({
      osuUid: 2002,
      nicknames: ['Main', 'Alt'],
      primaryNickIndex: 0,
      contacts: { qq: ['111'], bili: [], discord: [], twitter: [] },
      records: [{ id: 1, text: 'Old record', level: 'green' }]
    })

    const payload = {
      schemaVersion: 1,
      app: 'osufinder',
      exportedAt: Date.now(),
      players: [
        {
          osuUid: '2002' as unknown as number,
          nicknames: ['Alt', 'NewNick'],
          primaryNickIndex: 0,
          contacts: { qq: ['111', '222'], bili: ['b1'], discord: [], twitter: [] },
          records: [
            { id: 2, text: 'old record', level: 'yellow' },
            { id: 3, text: 'Fresh record', level: 'red' }
          ],
          createdAt: 100,
          updatedAt: 200
        },
        {
          osuUid: '3003' as unknown as number,
          nicknames: ['First', 'LegacyMain'],
          primaryNickname: 'LegacyMain',
          contacts: { qq: [], bili: [], discord: ['dc'], twitter: [] },
          records: [],
          createdAt: 100,
          updatedAt: 200
        }
      ]
    } as unknown as ExportData

    const result = await playersRepo.importData(payload)
    expect(result).toEqual({ added: 1, merged: 1, total: 2 })

    const p2002 = await playersRepo.getByOsuUid(2002)
    expect(p2002?.nicknames).toEqual(['Main', 'Alt', 'NewNick'])
    expect(p2002?.primaryNickIndex).toBe(0)
    expect(p2002?.contacts.qq).toEqual(['111', '222'])
    expect(p2002?.records.map((r) => r.text)).toEqual(['Old record', 'Fresh record'])

    const p3003 = await playersRepo.getByOsuUid(3003)
    expect(p3003?.primaryNickIndex).toBe(1)
  })

  it('imports tournaments by name + edition and restores backup atomically', async () => {
    await tournamentRepo.create({
      name: 'OCWC',
      edition: '2025',
      ts: 8,
      ms: 4,
      teams: [{ _id: 't1', name: 'China', members: [10], rank: '' }]
    })

    const backup: ExportData = {
      schemaVersion: 1,
      app: 'osufinder',
      kind: 'backup',
      exportedAt: Date.now(),
      players: [
        {
          osuUid: 10,
          nicknames: ['Player10'],
          primaryNickIndex: 0,
          contacts: { qq: [], bili: [], discord: [], twitter: [] },
          records: [],
          createdAt: 1,
          updatedAt: 1
        }
      ],
      tournaments: [
        {
          name: 'OCWC',
          edition: '2025',
          ts: 8,
          ms: 4,
          rankSet: [{ l: 1, r: 1 }],
          teams: [{ _id: 't1', name: 'China', members: [10, 20], rank: '#1' }],
          createdAt: 1,
          updatedAt: 2
        }
      ]
    }

    const res = await importBackup(backup)
    expect(res.playerResult).toEqual({ added: 1, merged: 0, total: 1 })
    expect(res.tournamentResult).toEqual({ added: 0, merged: 1 })

    const allT = await tournamentRepo.getAll()
    expect(allT).toHaveLength(1)
    expect(allT[0].teams[0].members).toEqual([10, 20])
    expect(allT[0].teams[0].rank).toBe('#1')
  })
})
