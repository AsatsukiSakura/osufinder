import { reactive } from 'vue'

export interface ConfirmOptions {
  title?: string
  message: string
  confirmText?: string
  cancelText?: string
  danger?: boolean
}

interface DialogState {
  open: boolean
  title: string
  message: string
  confirmText: string
  cancelText: string
  danger: boolean
  resolve: ((value: boolean) => void) | null
}

interface QueuedDialog {
  options: ConfirmOptions
  resolve: (value: boolean) => void
}

const queue: QueuedDialog[] = []

export const dialogState = reactive<DialogState>({
  open: false,
  title: '请确认',
  message: '',
  confirmText: '确认',
  cancelText: '取消',
  danger: false,
  resolve: null
})

function showDialog(options: ConfirmOptions, resolve: (value: boolean) => void) {
  dialogState.title = options.title ?? '请确认'
  dialogState.message = options.message
  dialogState.confirmText = options.confirmText ?? '确认'
  dialogState.cancelText = options.cancelText ?? '取消'
  dialogState.danger = options.danger ?? false
  dialogState.resolve = resolve
  dialogState.open = true
}

/** 替代原生 confirm 的 Promise 化确认框（并发触发时自动排队，防止挂起） */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (dialogState.open) {
      queue.push({ options, resolve })
      return
    }
    showDialog(options, resolve)
  })
}

export function closeDialog(result: boolean) {
  const resolve = dialogState.resolve
  dialogState.resolve = null
  dialogState.open = false
  resolve?.(result)

  const next = queue.shift()
  if (next) {
    showDialog(next.options, next.resolve)
  }
}
