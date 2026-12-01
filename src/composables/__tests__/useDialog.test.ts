import { describe, expect, it } from 'vitest'
import { closeDialog, confirmAction, dialogState } from '../useDialog'

describe('useDialog', () => {
  it('resolves confirm and cancel actions', async () => {
    const p1 = confirmAction({ title: '确认删除', message: '确定吗？', danger: true })
    expect(dialogState.open).toBe(true)
    expect(dialogState.title).toBe('确认删除')
    expect(dialogState.danger).toBe(true)

    closeDialog(true)
    expect(dialogState.open).toBe(false)
    await expect(p1).resolves.toBe(true)

    const p2 = confirmAction({ message: '取消测试' })
    closeDialog(false)
    await expect(p2).resolves.toBe(false)
  })

  it('queues concurrent confirmAction calls and resolves all in FIFO order', async () => {
    const p1 = confirmAction({ message: '第一个' })
    const p2 = confirmAction({ message: '第二个' })
    const p3 = confirmAction({ message: '第三个' })

    expect(dialogState.open).toBe(true)
    expect(dialogState.message).toBe('第一个')

    closeDialog(true)
    expect(dialogState.open).toBe(true)
    expect(dialogState.message).toBe('第二个')

    closeDialog(false)
    expect(dialogState.open).toBe(true)
    expect(dialogState.message).toBe('第三个')

    closeDialog(true)
    expect(dialogState.open).toBe(false)

    await expect(Promise.all([p1, p2, p3])).resolves.toEqual([true, false, true])
  })
})
