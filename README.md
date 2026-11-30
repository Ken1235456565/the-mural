# the mural

双击 `the mural.html` 在桌面浏览器里试玩。文件可以离线打开。WASD 移动，鼠标转向，走近石板或石钮后，用画面中央准星对准并按 E 互动，Esc 暂停。浏览器无法锁定鼠标时，可以按住鼠标拖动视角，也可以用方向键转向；把可见鼠标指向石板或石钮后按 E 或直接点击也能互动。选中的目标会显示边框，距离太远时会提示继续走近。

首次构建需要 Node.js 和 npm。在项目目录运行：

```sh
npm ci
npm run build
```

构建脚本将 Three.js、游戏代码和样式打包进 `the mural.html`。改石板、图案顺序、石钮和房间尺寸从 [src/level.js](src/level.js) 入手，谜题的接通和开门规则位于 [src/puzzle.js](src/puzzle.js)。修改后重新构建即可。

[玩法与验收标准](核心玩法与最小可玩版.md) · [研究意图](研究意图.md)
