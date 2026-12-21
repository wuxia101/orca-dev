const base = require('./electron-builder.config.cjs')

const productName = 'Orca Dev'

module.exports = {
  ...base,
  appId: 'io.github.wuxia101.orca.personal',
  productName,
  extraMetadata: { ...base.extraMetadata, name: 'orca-personal', productName },
  protocols: [],
  publish: null,
  mac: { ...base.mac, identity: '-', fileAssociations: [] }
}
