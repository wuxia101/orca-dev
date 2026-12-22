const base = require('./electron-builder.config.cjs')

const productName = 'Orca Dev'

module.exports = {
  ...base,
  appId: 'io.github.wuxia101.orca.personal',
  productName,
  extraMetadata: { ...base.extraMetadata, name: 'orca-personal', productName },
  protocols: [],
  publish: null,
  mac: {
    ...base.mac,
    icon: 'resources/build/orca-dev.icns',
    identity: '-',
    fileAssociations: [],
    extraResources: [
      ...base.mac.extraResources,
      {
        from: 'examples/plugins/cnb-tasks',
        to: 'plugins/personal/cnb-tasks',
        filter: ['orca-plugin.json', 'src/*.ts', 'src/*.tsx']
      },
      {
        from: 'examples/plugins/tapd-tasks',
        to: 'plugins/personal/tapd-tasks',
        filter: ['orca-plugin.json', 'main.mjs', 'connection.html', 'connection.js', 'README.md']
      }
    ]
  }
}
