import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { getUserPluginsDir } from '../../plugins/discovery/plugin-discovery'
import { installStagedPluginTree } from '../../plugins/installation/plugin-install-staging'
import { pluginPathExists } from '../../plugins/installation/plugin-path-exists'
import { serializePluginMutation } from '../../plugins/installation/plugin-mutation-queue'
import { teamAllowsMemberPluginSource } from '../../plugins/installation/plugin-team-install-policy'
import type { PluginService } from '../../plugins/plugin-service'

export async function seedPersonalTaskPlugins(
  service: PluginService,
  resourcesPath: string
): Promise<void> {
  const id = 'cnb-tasks'
  const pluginKey = `local.${id}`
  const { options } = service
  const pluginsDir = getUserPluginsDir(options.userDataPath)
  const source = join(resourcesPath, 'plugins', 'personal', id)
  // The marker survives uninstall so a later launch respects removal.
  const marker = join(pluginsDir, '.personal-cnb-seeded')
  const installed = await serializePluginMutation(pluginsDir, async () => {
    if (
      (await pluginPathExists(marker)) ||
      !options.isPluginSystemEnabled() ||
      !teamAllowsMemberPluginSource() ||
      options.getRequiredPlugins?.()?.includes(pluginKey) ||
      options.getPluginKillListEntry?.(pluginKey)
    ) {
      return false
    }
    if (
      (await pluginPathExists(join(pluginsDir, pluginKey))) ||
      service.findValidPlugin(pluginKey)
    ) {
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
