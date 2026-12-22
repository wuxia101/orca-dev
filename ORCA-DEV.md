# Orca Dev 个人版维护指南

用官方 Orca 做日常工作，在独立工作区运行源码版。个人功能进入 `personal`，尚未被官方采纳的 PR 先在 `preview` 或临时分支试用。官方版保持可用，即使开发版启动失败，也能继续修复代码。

## 仓库和工作区

| 分支       | 示例目录        | 用途                 | 跟踪分支          |
| ---------- | --------------- | -------------------- | ----------------- |
| `main`     | `orca-dev`      | 只快进同步官方主干   | `upstream/main`   |
| `personal` | `orca-personal` | 维护个人功能和本指南 | `origin/personal` |
| `preview`  | `orca-preview`  | 组合试用多个 PR      | `origin/preview`  |

- `origin` 指向 [个人 Fork](https://github.com/wuxia101/orca-dev)，是默认推送目标。Fork 公开，提交前检查是否包含本机数据或凭据。
- `upstream` 指向 [官方仓库](https://github.com/stablyai/orca)，日常只拉取 `main`，避免 macOS 上仅大小写不同的分支名发生冲突。其他分支和 PR 可按需获取。
- 新个人功能从 `personal` 建立 `feat/*` 或 `fix/*` 分支。向个人版提 PR 时，确认目标是 `wuxia101/orca-dev` 的 `personal`。
- Git 远程和分支设置由本地各工作区共享。重新克隆时需要重新配置，Fork 不会自动同步官方更新。

## 同步官方更新

先确认各工作区的 `git status -sb` 符合预期，保存未提交修改。以下命令按工作区分别执行。首次使用前按[开发环境说明](docs/development.md)安装依赖。推送前按 [AGENTS.md](AGENTS.md) 执行检查。

在 `main` 工作区同步官方代码。

```bash
git fetch upstream main
git merge --ff-only upstream/main
ORCA_BACKGROUND_LAUNCH=1 pnpm check:changed && git push origin main
```

如果无法快进，先检查本地是否有个人提交。避免强制覆盖已发布的分支。

在 `personal` 工作区合入更新，验证个人功能后推送。

```bash
git merge main
ORCA_BACKGROUND_LAUNCH=1 pnpm check:changed && git push origin personal
```

遇到冲突时暂停后续步骤。解决冲突并提交，或在合并仍进行时执行 `git merge --abort`。如果 `preview` 没有独立改动，可在该工作区用 `git merge --ff-only personal` 跟进。

## 提前试用官方 PR

在[官方 PR 列表](https://github.com/stablyai/orca/pulls)确认编号、目标分支和依赖。下面用 12345 作为示例。拉取 PR 不会修改官方仓库。先审查改动，尤其是安装脚本、依赖、原生模块和 Electron 主进程。

在 `preview` 工作区执行以下命令。示例假定 PR 的目标是官方 `main`。

```bash
pr=12345
git fetch upstream main
git fetch upstream "refs/pull/$pr/head"
head_sha=$(git rev-parse FETCH_HEAD)
git log -1 --oneline "$head_sha"
git diff --stat "upstream/main...$head_sha"
git diff "upstream/main...$head_sha"
```

确认拉取成功后，在同一终端选择一种试用方式。

- 只看 PR 原样运行的效果，可用 `git worktree add -b "try/pr-$pr" "../orca-pr-$pr" "$head_sha"` 创建临时工作区。
- 想和个人功能一起使用，在干净的 `preview` 上执行 `git merge --no-ff -m "试用 stablyai/orca#$pr ($head_sha)" "$head_sha"`。逐个合并并验证，保留 PR 编号和准确提交。作者后续推送的代码需要重新拉取和审查。

只在可信的工作区安装依赖。Worktree 和独立配置目录都无法限制代码访问本机文件。对来源不明的改动，使用没有个人凭据的隔离环境，不要导入日常账号和 SSH 配置。

## 运行和恢复

在选定的工作区安装依赖。下面的启动命令供本人手动交互使用。自动化验证须遵守仓库的后台启动规则。

```bash
pnpm install --frozen-lockfile
pnpm -C mobile install --frozen-lockfile
pnpm dev
```

macOS 开发模式已有独立的 Orca Dev 身份。链接工作区默认各有自己的数据目录和端口，实际路径见 `out/dev-instance.json`。删除工作区前先备份需要保留的开发数据。日常试用无须打包，也不要用默认的 macOS 安装包覆盖官方应用。

若官方已经合入某个 PR，先同步 `personal`。从更新后的 `personal` 新建一个体验工作区，例如 `git worktree add -b preview-next ../orca-preview-next personal`，只重放仍需要的 PR。保留旧工作区用于比对和回退，避免重复合入官方已压缩合并的提交。需要撤销已发布的单个试用合并时，先核对父提交，确认第一父提交是原体验分支后再使用 `git revert -m 1 合并提交号`。

## 构建 Apple Silicon 个人版

`personal` 已合入 [Doubao CLI ACP #74141](https://github.com/stablyai/orca/pull/74141) 的 `15c104a9794c`。在终端用 `doubao --version` 确认可用，按需运行 `doubao login`，在新聊天的智能体列表里选择 **Doubao CLI**。自定义 MCP 服务不一定能在豆包中使用，注意会话中的服务跳过提示。

在装好依赖、Xcode 和 Rust 工具链的 Mac 上执行以下命令。打包用本地临时签名，不上传发布。

```bash
set -e
pnpm run build:desktop:assets
pnpm run build:native
pnpm run ensure:electron-runtime
export ORCA_BUILD_COMMIT=$(git rev-parse HEAD)
export ORCA_LOCAL_BUILD_VERSION=$(node --input-type=module -e "import {getLocalBuildIdentity} from './config/scripts/desktop-distribution/macos/build-mac-local.mjs';console.log(getLocalBuildIdentity().version)")
CSC_NAME=- ORCA_COMPUTER_MACOS_SIGN_IDENTITY=- CSC_IDENTITY_AUTO_DISCOVERY=false \
  pnpm exec electron-builder --config config/electron-builder.personal.cjs --mac dir --arm64 --publish never
codesign --verify --deep --strict "dist/mac-arm64/Orca Dev.app"
```

将 `dist/mac-arm64/Orca Dev.app` 安装到 `/Applications/Orca Dev.app`。安装后从该路径启动，默认图标右下角有橙色 D。不要从其他工作树的 `dist` 目录启动旧构建，它们共用个人版配置，可能无法识别 TAPD 等插件。个人版使用 `io.github.wuxia101.orca.personal`，数据位于 `~/Library/Application Support/Orca Dev`，不接管 `orca://` 和官方更新。应用内置的命令行入口位于 `Contents/Resources/bin/orca`，不用替换系统的 `orca`。本地签名没有经过 Apple 公证。升级时手动重新打包，退出旧个人版主程序后再替换。

个人版的 macOS 安装图标 `resources/build/orca-dev.icns` 与运行时默认图标均来自 `resources/icon-dev-mac.png`。更换素材时，用 `iconutil` 重新打包各尺寸的图标。

## TAPD 任务

Apple Silicon 个人版集成了[第三方任务源接口 #26282](https://github.com/stablyai/orca/pull/26282)和 [TAPD Tasks 示例 #47720](https://github.com/stablyai/orca/pull/47720)。打包时从 `examples/plugins/tapd-tasks` 复制插件。个人版首次启动插件系统时按本地插件安装，保留已有安装和用户的卸载选择。

1. 在 **Settings → Plugins** 中审核并启用 **TAPD Tasks**（`local.tapd-tasks`）。它使用独立的 Node.js 进程，以你的用户权限执行代码。
2. 填写一个 TAPD 项目数字 ID 和已添加到 Orca 的项目目录绝对路径。
3. 在右侧栏 **TAPD Connection** 保存只读访问令牌。令牌只填在插件面板里。
4. 在 **Tasks → TAPD** 中切换需求、缺陷、任务。可按标题或 `#完整ID` 搜索。从详情页选择 **Start workspace** 时会一起带入描述，确认项目和提示词后再创建工作区。

插件只读，不会自动更新任务状态。插件卸载后不会随重启自动装回。需要重装或升级插件时，从个人版应用包的 `Contents/Resources/plugins/personal/tapd-tasks` 目录重新安装本地插件。

## 任务来源的显示设置

在 **设置 → 任务来源** 展开 CNB 或 TAPD，查看配置入口。显示或隐藏只改变任务页，不会关闭插件或删除凭据。「插件已启用」只表示插件可以加载，仓库、项目与令牌仍需单独配置。CNB 与 GitHub 共用列表，隐藏 GitHub 也会隐藏 CNB。

## CNB 任务与代码评审

个人版集成了 [CNB Tasks #54994](https://github.com/stablyai/orca/pull/54994) 和 [CNB Review #54103](https://github.com/stablyai/orca/pull/54103)，并复用了 [#70869](https://github.com/stablyai/orca/pull/70869) 的图标和本地 Git 远程地址识别逻辑。任务列表与评审直接调用 CNB API。终端和智能体可以另行使用官方 `@cnbcool/cnb-cli`、MCP 和 Skills。

1. 在 **Settings → Plugins** 审核 **CNB 任务**（`local.cnb-tasks`）。它能以当前用户权限执行代码、读取工作区及创建工作区。首次安装后等待审核，卸载后保留卸载选择。
2. 在本机的 **Settings → Integrations → Task providers → CNB** 选择检测出的本地 CNB 仓库，或填写 `组织/项目` 并保存。一次配置一个仓库。只检测到一个仓库时会预填，仍需确认保存。
3. 在 **Tasks** 顶部选择 CNB 图标，切换 Issue 和 PR，打开详情后可以关联工作区。CNB 复用 GitHub 任务表，请保留 GitHub 任务源可见。写操作需预览和确认，能执行的操作取决于账号和令牌权限。
4. **Source Control → Checks** 根据 Git 远程地址和分支匹配 CNB PR，展示变更文件和检查。此功能可以独立使用。

桌面任务和评审共用同一份受系统保护的 CNB 令牌。**Settings → Integrations → Review providers → CNB** 也能管理它，更新或删除会同时影响两处。只授予实际所需权限。CLI 和 MCP 的凭据独立管理，应用不会自动复制它们。升级插件时可从应用的 `Contents/Resources/plugins/personal/cnb-tasks` 重新安装。
