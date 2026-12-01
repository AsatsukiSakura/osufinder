import { showToast } from '../composables/useToast'

/** 复制文本到剪贴板并给出轻提示 */
export async function copyText(text: string, label?: string): Promise<boolean> {
  if (!text) return false
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
    } else {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(textarea)
      if (!ok) throw new Error('execCommand failed')
    }
    showToast(label ? `已复制${label}：${text}` : `已复制：${text}`, 'success', 1800)
    return true
  } catch {
    showToast('复制失败，请手动选中复制', 'error')
    return false
  }
}
