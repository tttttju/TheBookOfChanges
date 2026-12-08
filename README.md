# 蓍草案簿

《蓍草案簿》是一款以《周易》大衍筮法为主题的中文互动叙事游戏。玩家从船主沈砚的拜帖开始，查阅筮录和案情事实，写下建议并盖印归档，再处理公仓案、拆阅沈砚的回信。

## 玩法

- **直接进言** · 选择「用旧筮录，帮他拿主意」，根据爻辞和卷内事实提出建议。
- **亲手分草查卦** · 跟随固定教学筮录练习分草、挂一和数策，再查卦进言。
- **3D 演策演示** · 从页首进入，可逐步查看或自动播放演策流程，观察从三变成一爻到六爻成卦、取辞的过程。

案簿保存在当前浏览器的本地存储中。盖印后可打开「案簿」回看记录，也可通过「重开」并确认清空来重新体验。

## 本地运行

CI 使用 Node.js 22.12.0。安装依赖并启动开发服务器后，打开终端显示的地址。

```bash
npm ci
npm run dev
```

项目使用 React、TypeScript 和 Vite，3D 演示使用 Three.js。执行 `npm run build` 生成 `dist/`，再用 `npm run preview` 本地预览生产构建。

## 测试

```bash
python3 -B -m unittest discover -s scripts
npm run check
npx playwright install --only-shell chromium
npm run test:browser
```

`npm run check` 运行 Vitest、取辞规则校验和生产构建。Playwright 使用生成的 `dist/` 测试浏览器中的剧情流程。Python 测试覆盖试玩观察表的计分逻辑。

## 代码结构

| 路径 | 内容 |
| --- | --- |
| [`src/engine/`](src/engine/) | 演策、查卦与取辞逻辑 |
| [`src/cases/`](src/cases/) | 案情、可选建议与结局 |
| [`src/components/`](src/components/) | 筮录界面、进言表单、案簿与 3D 演示 |
| [`src/journal.ts`](src/journal.ts) | 进言、归档与本地存储 |
| [`browser/`](browser/) | Playwright 端到端测试 |
| [`audit/results.md`](audit/results.md) | 项目验收与文档审计记录 |
