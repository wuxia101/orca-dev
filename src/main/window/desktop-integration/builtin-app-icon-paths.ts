import { app } from 'electron'
import classicIcon from '../../../../resources/icon.png?asset'
import classicDevIcon from '../../../../resources/icon-dev.png?asset'
import classicDevMacIcon from '../../../../resources/icon-dev-mac.png?asset'
import watercolorIcon from '../../../../resources/app-icons/orca-watercolor.png?asset'
import watercolorMacIcon from '../../../../resources/app-icons/orca-watercolor-mac.png?asset'
import blueIcon from '../../../../resources/app-icons/orca-blue.png?asset'
import type { BuiltInAppIconId } from '../../../shared/app-lifecycle/identity/app-icon'
import { isPersonalMacBuild } from '../../startup/profile-startup/personal-mac-build'

const isMac = process.platform === 'darwin'
const devIcon = isMac ? classicDevMacIcon : classicDevIcon

// The -mac variants sit in Apple's 824/1024 icon tile; Windows and Linux keep their larger tiles.
export const APP_ICON_PATHS = {
  classic: app?.isPackaged && !isPersonalMacBuild ? classicIcon : devIcon,
  watercolor: isMac ? watercolorMacIcon : watercolorIcon,
  blue: blueIcon
} satisfies Record<BuiltInAppIconId, string>
