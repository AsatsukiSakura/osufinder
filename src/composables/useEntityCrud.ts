import type { Ref } from 'vue'
import { showToast } from './useToast'
import { confirmAction } from './useDialog'

export interface CrudRepo<TCreate, TUpdate, TId extends number | string> {
  create(data: TCreate): Promise<unknown>
  update(id: TId, data: TUpdate): Promise<unknown>
  remove(id: TId): Promise<void>
}

export interface CrudContext<TId extends number | string> {
  isEdit: Ref<boolean>
  emit: {
    (event: 'saved'): void
    (event: 'deleted'): void
  }
  label: string
  refreshLastUpdated?: (entity?: { updatedAt?: number } | null) => void
  getDeleteMessage?: (id: TId) => Promise<string> | string
}

export interface SaveOptions<TCreate, TUpdate, TId extends number | string> {
  buildData: () => TUpdate
  buildCreateData?: () => TCreate
  validate?: () => string | undefined
  id: TId | null | undefined
  onError?: (err: unknown) => void
}

export function useEntityCrud<TCreate, TUpdate = TCreate, TId extends number | string = number>(
  repo: CrudRepo<TCreate, TUpdate, TId>,
  { isEdit, emit, label, refreshLastUpdated, getDeleteMessage }: CrudContext<TId>
) {
  async function save({ buildData, buildCreateData, validate, id, onError }: SaveOptions<TCreate, TUpdate, TId>) {
    const errMsg = validate?.()
    if (errMsg) {
      showToast(errMsg, 'error')
      return
    }
    try {
      const wasEdit = isEdit.value
      if (wasEdit) {
        if (id === null || id === undefined) {
          throw new Error('缺少实体标识，无法更新')
        }
        await repo.update(id, buildData())
      } else {
        const createData = buildCreateData ? buildCreateData() : (buildData() as unknown as TCreate)
        await repo.create(createData)
      }
      refreshLastUpdated?.({ updatedAt: Date.now() })
      emit('saved')
      showToast(wasEdit ? '已更新' : '已保存', 'success')
    } catch (err) {
      if (onError) {
        onError(err)
        return
      }
      showToast('保存失败', 'error')
      console.error(err)
    }
  }

  async function remove(id: TId | null | undefined) {
    if (id === null || id === undefined || id === '' || !isEdit.value) return
    const defaultMsg = `确定要删除${label}吗？此操作不可撤销。`
    const message = getDeleteMessage ? await getDeleteMessage(id) : defaultMsg
    const ok = await confirmAction({
      title: `删除${label}`,
      message,
      confirmText: '删除',
      danger: true
    })
    if (!ok) return
    try {
      await repo.remove(id)
      emit('deleted')
      showToast('已删除', 'success')
    } catch (err) {
      showToast('删除失败', 'error')
      console.error(err)
    }
  }

  return { save, remove }
}
