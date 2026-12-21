export const isPersonalMacBuild =
  process.platform === 'darwin' && process.execPath.endsWith('/Contents/MacOS/Orca Dev')
