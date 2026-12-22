import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { getUserPluginsDir } from '../../plugins/discovery/plugin-discovery'
import { installStagedPluginTree } from '../../plugins/installation/plugin-install-staging'
import { serializePluginMutation } from '../../plugins/installation/plugin-mutation-queue'
import { teamAllowsMemberPluginSource } from '../../plugins/installation/plugin-team-install-policy'
import type { PluginService } from '../../plugins/plugin-service'

export async function seedPersonalTaskPlugins(
  service: PluginService,
  resourcesPath: string
): Promise<void> {
  for (const provider of ['tapd', 'cnb'] as const) {
    try {
      await seedTaskPlugin(service, resourcesPath, provider)
    } catch (error) {
      console.warn(`[plugins] failed to install ${provider} tasks:`, error)
    }
  }
}

async function seedTaskPlugin(
  service: PluginService,
  resourcesPath: string,
  provider: 'tapd' | 'cnb'
): Promise<void> {
  const id = `${provider}-tasks`
  const pluginKey = `local.${id}`
  const { options } = service
  const pluginsDir = getUserPluginsDir(options.userDataPath)
  const source = join(resourcesPath, 'plugins', 'personal', id)
  // The marker survives uninstall so a later launch respects removal.
  const marker = join(pluginsDir, `.personal-${provider}-seeded`)
  const installed = await serializePluginMutation(pluginsDir, async () => {
    if (
      existsSync(marker) ||
      !options.isPluginSystemEnabled() ||
      !teamAllowsMemberPluginSource() ||
      options.getRequiredPlugins?.()?.includes(pluginKey) ||
      options.getPluginKillListEntry?.(pluginKey)
    ) {
      return false
    }
    if (existsSync(join(pluginsDir, pluginKey)) || service.findValidPlugin(pluginKey)) {
      await writeFile(marker, '', { flag: 'wx' })
      return false
    }
    const result = await installStagedPluginTree({
      pluginsDir,
      stagingDir: source,
      hostVersion: options.hostVersion,
      identity: { pluginKey },
      source: { kind: 'local-path', path: source },
      resolvedCommit: null,
      blockedPluginReason: (key) => options.getPluginKillListEntry?.(key)?.reason ?? null
    })
    if (!result.ok) {
      throw new Error(result.error)
    }
    await writeFile(marker, '', { flag: 'wx' })
    return true
  })
  if (installed) {
    await service.refresh()
  }
}
