import { CnbIcon } from '@/components/icons/CnbIcon'
import { CnbConnectorLink } from '@/components/integrations/cnb/CnbConnectorLink'
import { resolvePluginPanelIcon } from '@/components/right-sidebar/plugin-panels/plugin-panel-activity-items'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import {
  isLivePlugin,
  usePluginListDerived
} from '@/store/plugins/catalog/plugin-contribution-catalog'
import type { PluginHostListEntry } from '../../../../../shared/plugins/plugin-list-entry'
import { pluginTaskSourceKey } from '../../../../../shared/plugins/tasks/plugin-task-source-ref'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import {
  CNB_TASK_PLUGIN_KEY,
  CNB_TASK_SOURCE_KEY
} from '../../../../../shared/work-items/cnb-issue-page'
import type { TaskProvider } from '../../../../../shared/work-items/task-providers'
import { openPluginsSettings } from '../navigation/open-plugins-settings'
import { TaskSourceProviderCard } from './TaskSourceProviderCard'
import { TaskSourceShowInTasksStep } from './TaskSourceShowInTasksStep'
import { TaskSourceStepRow } from './TaskSourceStepRow'

function installedSources(plugins: readonly PluginHostListEntry[]) {
  const sources = plugins.flatMap((plugin) =>
    (plugin.taskSources ?? []).map((source) => ({
      plugin,
      key: pluginTaskSourceKey({ pluginKey: plugin.pluginKey, sourceId: source.id }),
      name: source.title,
      Icon: resolvePluginPanelIcon(source.icon)
    }))
  )
  // CNB uses the native issue and PR table instead of contributing a plugin tab.
  const cnb = plugins.find((plugin) => plugin.pluginKey === CNB_TASK_PLUGIN_KEY)
  if (cnb && window.api.plugins?.cnbNativeTasks) {
    sources.unshift({ plugin: cnb, key: CNB_TASK_SOURCE_KEY, name: 'CNB', Icon: CnbIcon })
  }
  return sources
}

export function PluginTaskSourceCards({
  settings,
  updateSettings,
  visibleProviders
}: {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void
  visibleProviders: TaskProvider[]
}) {
  const t = useTranslate()
  const sources = usePluginListDerived(installedSources)
  const hidden = settings.hiddenPluginTaskSources ?? []
  return sources.map(({ plugin, key, name, Icon }) => {
    const cnb = key === CNB_TASK_SOURCE_KEY
    const needsGithub = cnb && !visibleProviders.includes('github')
    const enabled = isLivePlugin(plugin)
    const visible = !needsGithub && !hidden.includes(key)
    const description = needsGithub
      ? t('tasks.plugins.github', 'Showing CNB also shows GitHub because they share a task list.')
      : cnb
        ? t('tasks.plugins.cnb', 'Browse CNB issues and pull requests alongside GitHub.')
        : key === 'local.tapd-tasks/tapd'
          ? t('tasks.plugins.tapd', 'Browse TAPD requirements, bugs and tasks.')
          : plugin.name
    const toggle = () => {
      updateSettings({
        hiddenPluginTaskSources: visible ? [...hidden, key] : hidden.filter((item) => item !== key),
        ...(visible && settings.defaultPluginTaskSource === key
          ? { defaultPluginTaskSource: null }
          : {}),
        ...(needsGithub ? { visibleTaskProviders: ['github', ...visibleProviders] } : {})
      })
    }
    const manage = (
      <Button type="button" size="sm" variant="secondary" onClick={openPluginsSettings}>
        {t('tasks.plugins.manage', 'Manage plugins')}
      </Button>
    )
    return (
      <TaskSourceProviderCard
        key={key}
        icon={<Icon className="size-4" />}
        name={name}
        description={description}
        readiness={{ checking: false, connected: enabled, visible }}
        visible={visible}
        canHide
        defaultExpanded={false}
        statusLabel={
          !enabled
            ? t('tasks.plugins.required', 'Check plugin')
            : visible
              ? t('tasks.plugins.enabled', 'Plugin enabled')
              : undefined
        }
        setupAction={!enabled ? manage : undefined}
        onToggleVisible={toggle}
      >
        <ol className="divide-y divide-border/50">
          <TaskSourceStepRow
            index={1}
            state={enabled ? 'done' : 'pending'}
            title={plugin.name}
            description={
              !enabled
                ? t(
                    'tasks.plugins.review',
                    'Review permissions and enable the plugin in Settings → Plugins.'
                  )
                : cnb
                  ? t(
                      'tasks.plugins.repository',
                      'Choose a repository and manage the token in Integrations.'
                    )
                  : key === 'local.tapd-tasks/tapd'
                    ? t(
                        'tasks.plugins.project',
                        'Set the project ID and folder under Plugins → TAPD Tasks. Save the token in TAPD Connection in the right sidebar.'
                      )
                    : t('tasks.plugins.settings', 'Manage this source in Settings → Plugins.')
            }
            action={enabled && cnb ? <CnbConnectorLink /> : manage}
          />
          <TaskSourceShowInTasksStep
            index={2}
            providerLabel={name}
            visible={visible}
            canHide
            onToggleVisible={toggle}
            description={
              needsGithub
                ? description
                : t(
                    'tasks.plugins.visibility',
                    'Hiding the source keeps the plugin and its settings.'
                  )
            }
          />
        </ol>
      </TaskSourceProviderCard>
    )
  })
}
