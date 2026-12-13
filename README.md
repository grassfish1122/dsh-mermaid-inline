# Mermaid Inline · DeepSeek Harness

非官方社区插件，分类：会话与消息 / 消息增强。在 DSH 对话中离线显示 `mermaid` 和 `mmd` 图表。流式输出期间保留原生代码块，完成后自动渲染。其他语言和未标记的代码块不受影响。

Offline Mermaid diagrams in DeepSeek Harness chat. Switch between source and diagram, zoom and pan, copy a PNG or export SVG/PNG. No CDN or remote rendering service.

![插件组件实拍：版本发布流程图与导出工具栏](assets/preview.png)

## 安装

在 DSH 的「插件 → 添加插件」中粘贴 [v1.0.0 安装包地址](https://github.com/grassfish1122/dsh-mermaid-inline/releases/download/v1.0.0/dsh-mermaid-inline.tgz)，或在命令行执行：

```sh
dsh plugin --profile web add github:grassfish1122/dsh-mermaid-inline#v1.0.0
```

按实际使用的配置替换 `web`。面向 DSH `^0.3.0-rc.1` 的 Web 界面和桌面客户端，不改变终端输出。仓库和发行包均含预构建客户端，无需安装脚本。请避免同时启用其他接管相同代码块的插件。

## 使用

让模型「用标注为 mermaid 的 Markdown 代码块画一个版本发布流程图」，例如：

````markdown
```mermaid
flowchart LR
    A[提交代码] --> B{测试通过？}
    B -->|是| C[发布版本]
    B -->|否| D[修复问题]
    D --> A
```
````

点击图表放大。滚轮或 + / - 缩放，拖动或方向键平移，0 复位，Esc 退出。切到「源码」可使用 DSH 原有的复制代码功能。图表工具栏可以复制 PNG 或下载 SVG、PNG；剪贴板写入依赖客户端权限。

## 本地安装与开发

使用 Node.js 22 或更新版本，在仓库根目录运行：

```sh
npm ci --ignore-scripts
npm run check
```

在 DSH 的插件管理中选择「添加插件」，选择当前目录。适用于 DSH 0.3.0-rc.1。安装是本地目录链接，请保留目录和构建产物。修改源码后重新构建并在插件管理中重新启用。运行时没有外部服务或 CDN 依赖。

## 边界

- 只负责消息的显示，不更改消息、提示词和历史数据。跟随 DSH 的明暗主题。
- Mermaid 在禁用网络的隔离环境中运行。图表显示为静态图片，不执行点击脚本，不支持外部图片、初始化指令及 YAML 前置配置。建议使用纯文本标签。
- 每图上限 50,000 个字符，流程图最多 500 条边。语法错误、超限或渲染失败时显示原因与源码。PNG 最长边不超过 8192 像素，像素总量不超过 1600 万。
- 通过 `conversation.chat.markdown.fence` 注册渲染组件。截图来自独立浏览器环境中的实际组件，使用示例数据。

## 许可与收录

插件采用 [MIT](LICENSE) 许可证。内置 [Mermaid](https://github.com/mermaid-js/mermaid) 的浏览器构建，附带[原始许可证](dist/Mermaid-LICENSE.txt)。

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库，并在该站展示插件信息。
