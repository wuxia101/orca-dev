const base = require('./electron-builder.config.cjs')

const productName = 'Orca Dev'

module.exports = {
  ...base,
  appId: 'io.github.wuxia101.orca.personal',
  productName,
  // Custom output directories under dist must not pull sibling builds into app.asar.
  files: [...base.files, '!dist{,/**/*}'],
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
      }
    ]
  }
}
