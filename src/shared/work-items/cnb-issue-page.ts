export const CNB_TASK_PLUGIN_KEY = 'local.cnb-tasks'
export const CNB_TASK_SOURCE_KEY = `${CNB_TASK_PLUGIN_KEY}/cnb`

export type CnbIssue = { number: string; title: string; state: 'open' | 'closed'; url: string }
export type CnbIssuePage = { repo: string; issues: CnbIssue[]; more: boolean }
