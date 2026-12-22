import { access } from 'node:fs/promises'
import type { BrowserWindow } from 'electron'
import {
  CUSTOM_APP_ICON_ID,
  normalizeAppIconId
} from '../../../shared/app-lifecycle/identity/app-icon'
import { APP_ICON_PATHS } from './builtin-app-icon-paths'
import { getCustomAppIconPath } from './custom-app-icon'

const isMac = process.platform === 'darwin'

/** Resolve the window icon path without synchronous fs calls. */
export async function resolveAsyncWindowIconPath(value: unknown): Promise<string> {
  const iconId = normalizeAppIconId(value)
  if (iconId !== CUSTOM_APP_ICON_ID) {
    return APP_ICON_PATHS[iconId]
  }
  const customPath = getCustomAppIconPath()
  try {
    await access(customPath)
    return customPath
  } catch {
    return APP_ICON_PATHS.classic
  }
}

/** Apply the configured app icon to a newly created non-macOS window asynchronously. */
export function applyAsyncWindowIcon(window: BrowserWindow, value: unknown): void {
  if (isMac) {
    return
  }
  void resolveAsyncWindowIconPath(value)
    .then((iconPath) => {
      if (!window.isDestroyed()) {
        window.setIcon(iconPath)
      }
    })
    .catch(() => {})
}
