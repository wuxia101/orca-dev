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

将 `dist/mac-arm64/Orca Dev.app` 复制到个人应用目录。个人版使用 `io.github.wuxia101.orca.personal`，数据位于 `~/Library/Application Support/Orca Dev`，不接管 `orca://` 和官方更新。应用内置的命令行入口位于 `Contents/Resources/bin/orca`，不用替换系统的 `orca`。本地签名没有经过 Apple 公证。升级时手动重新打包，退出旧个人版后再替换。
