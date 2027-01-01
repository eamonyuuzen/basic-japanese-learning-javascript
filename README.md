# KanaFlow

日语五十音权重与易混假名练习工具。

在线访问：https://eamonyuuzen.github.io/basic-japanese-learning-javascript/

## 功能

- **权重与范围控制**：支持自由调节平假名、平假拗音、片假名、片假拗音的出题权重，支持按行（あ行～わ行）与浊音/半浊音筛选。
- **薄弱项加权**：根据历史正确率与反应时间，自动提高易错和慢反应假名的出现频率。
- **易混淆记录与 30 秒专练**：自动统计混淆对（如 `シ/ツ`、`ソ/ン`、`ぬ/め`），给出字形辨析并可发起 30 秒专项练习。
- **五十音掌握热力图**：覆盖 208 个假名，随练习进度着色；点击任意假名可听发音并查看正确率。
- **多模式与容错**：支持看假名写罗马音（兼容 `shi/si`、`chi/ti`、`tsu/tu`、`fu/hu` 等拼法）、看罗马音写假名（支持 `じ/ぢ`、`ず/づ` 等价假名容错）以及听音四选一。

## 目录结构

```text
src/
├── core/
│   ├── adaptive.ts  # 权重采样、薄弱项加权、掌握度分级与混淆统计
│   ├── judge.ts     # 多拼法判定、等价假名容错与听音选项生成
│   ├── storage.ts   # localStorage 持久化与 JSON 备份恢复
│   └── types.ts
├── data/
│   └── kana.ts      # 208 个假名数据与易混字形提示
├── styles/
│   └── main.css
└── main.ts
tests/               # Vitest 单元测试
```

## 本地运行

```bash
npm install
npm run dev
npm test
npm run build
```

## License

[Apache-2.0](./LICENSE)
