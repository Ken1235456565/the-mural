# the mural

双击 `the mural.html` 在桌面浏览器里试玩。文件可以离线打开。WASD 移动，鼠标转向，走近石板或石钮后，用画面中央准星对准并按 E 互动，Esc 暂停。浏览器无法锁定鼠标时，可以按住鼠标拖动视角，也可以用方向键转向；把可见鼠标指向石板或石钮后按 E 或直接点击也能互动。选中的目标会显示边框，距离太远时会提示继续走近。

首次构建需要 Node.js 和 npm。在项目目录运行：

```sh
npm ci
npm run build
```

构建脚本将 Three.js、游戏代码和样式打包进 `the mural.html`。改石板、图案顺序、石钮和房间尺寸从 [src/level.js](src/level.js) 入手，谜题的接通和开门规则位于 [src/puzzle.js](src/puzzle.js)。修改后重新构建即可。

运行规则与构建检查：

```sh
npm test
```

浏览器回放需要安装桌面 Chrome。安装录像编码器后运行：

```sh
PLAYWRIGHT_SKIP_BROWSER_GC=1 npx playwright install ffmpeg
npm run build
npm run test:browser
```

测试直接打开构建后的本地 HTML，关闭网络，用真实键盘和鼠标输入完成解谜、错误重试、暂停、继续和重启；另一条路径由浏览器沙箱禁止鼠标锁定，验证拖动视角和点击互动。默认只运行一个浏览器工作进程。录像、逐步状态与截图保存在 `test-results/`，追踪文件可用 `npx playwright show-trace <trace.zip>` 打开。独立 HTML 在网址末尾添加 `#verify` 时提供只读状态快照，便于回放验证；快照不能修改游戏状态。

规则测试穷举原关卡的 64 种角度与 27 组三符号输入。`tests/puzzle.test.js` 中两项固定端点变更是明确标记的合成负例，其余枚举使用原始关卡；完整通关证据来自真实浏览器回放。验证范围和演示见 [验证记录](docs/verification.md)。

[玩法与验收标准](核心玩法与最小可玩版.md) · [研究意图](研究意图.md)
