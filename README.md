# HTMLProject

前端学习、代码练习与项目实践仓库，覆盖 HTML、CSS、JavaScript、TypeScript、Vue、React、WebGL、Three.js、Vite 和 Node.js 等内容。

仓库中的代码主要用于：

- 记录学习过程和实验结果
- 保存可独立查看的基础示例
- 演示前端工程化与服务端开发
- 整理面试题、复习资料和项目实践

## 目录导航

| 目录 | 内容 |
| --- | --- |
| [01-WebStudy-master](./01-WebStudy-master/) | 综合课程归档：基础布局、H5+CSS3、JavaScript 基础/高级、jQuery、Node、Ajax、Promise、Axios 等 |
| [02-html](./02-html/) | HTML 语义化、页面结构、基础标签与 SVG 素材 |
| [03-css](./03-css/) | CSS 选择器、三大特性、布局（浮动/定位/弹性）、动画与页面样式 |
| [04-javascript](./04-javascript/) | JavaScript 语法、ES6、DOM、算法、手写（Promise/bind/call/继承/防抖节流）与[设计模式](./04-javascript/设计模式/) |
| [05-typeScript](./05-typeScript/) | TypeScript 语法、类型系统、编译配置；含[字牌游戏](./05-typeScript/202611/闲逸碰胡.html)等实战与[设计模式示例集](./05-typeScript/202612/) |
| [06-vue](./06-vue/) | Vue 2/3 学习示例、组件、render 函数与新手引导 |
| [07-react](./07-react/) | React 基础库文件、devtools 与学习示例 |
| [08-webgl](./08-webgl/) | WebGL 着色器、矩阵变换、纹理与 3D 渲染示例 |
| [09-threeJs](./09-threeJs/) | Three.js 场景、模型加载、材质与 3D 交互示例 |
| [10_前端工程化](./10_前端工程化/) | 前端工程化课程：模块化、monorepo（pnpm + husky + commitizen + eslint）、canvas、文件上传等 |
| [11-vite](./11-vite/) | Vite 项目实践与面试问题整理 |
| [12-nodejs](./12-nodejs/) | Node.js：HTTP、文件系统（fs）、Express、中间件与路由示例 |
| [99-泡椒思志项目](./99-泡椒思志项目/) | SDK、H5 引擎和业务项目实践 |
| [100_前端面试](./100_前端面试/) | 面试题（八股文 PDF）、[复习资料](./100_前端面试/2026/面试准备.md)与简历模板 |

## 精选示例

| 示例 | 位置 | 说明 |
| --- | --- | --- |
| 闲逸碰胡 | [05-typeScript/202611/闲逸碰胡.html](./05-typeScript/202611/闲逸碰胡.html) | 单文件 TypeScript 实现的 80 张字牌（跑胡子）游戏，含煨/跑/提、听牌提示、拖拽手牌等完整规则 |
| TS 设计模式集 | [05-typeScript/202612/](./05-typeScript/202612/) | 类型安全的发布订阅、GoF 装饰器、`@decorator` 语法、Set/Map/WeakSet/WeakMap、Proxy+Reflect（带 `tsconfig.json`） |
| 小游戏合集 | [05-typeScript/202611/](./05-typeScript/202611/) | 2048、扫雷、俄罗斯方块、全屏代码雨 |
| 前端设计模式 | [04-javascript/设计模式/](./04-javascript/设计模式/) | 单例、发布订阅、抽象工厂、桥接、模块、组合等 HTML 示例 |
| Vite 项目 | [11-vite/vite-project-20260131](./11-vite/vite-project-20260131/) | 基于 Vite 7 的可运行项目模板 |
| Node 服务 | [12-nodejs/202611/](./12-nodejs/202611/) | Express + body-parser + formidable + 中间件/路由示例 |

## 项目结构

```text
HTMLProject/
├── 01-WebStudy-master/      # 综合课程归档
├── 02-html/                 # HTML
├── 03-css/                  # CSS
├── 04-javascript/           # JavaScript（含设计模式、算法）
├── 05-typeScript/           # TypeScript（含游戏、设计模式集）
├── 06-vue/                  # Vue
├── 07-react/                # React
├── 08-webgl/                # WebGL
├── 09-threeJs/              # Three.js
├── 10_前端工程化/           # 前端工程化（渡一课程）
├── 11-vite/                 # Vite
├── 12-nodejs/               # Node.js
├── 99-泡椒思志项目/         # 项目实践
├── 100_前端面试/            # 面试资料
├── .vscode/                 # VS Code 配置
├── .gitignore
└── README.md
```

## 快速开始

本仓库不是单一应用，根目录没有统一的安装和启动命令。请进入具体项目目录后，再根据该目录中的 `package.json` 安装依赖。

### Vite 项目

```bash
cd 11-vite/vite-project-20260131
npm install
npm run dev
```

生产构建：

```bash
npm run build
npm run preview
```

### TypeScript 示例

`05-typeScript/202612/` 内置 `tsconfig.json`，可直接编译运行（已开启 `experimentalDecorators`、`--strict`）：

```bash
cd 05-typeScript/202612
npx tsc            # 编译到 ./dist
node ./dist/PubSub.js          # 运行发布订阅示例
node ./dist/proxy-reflect.js   # 运行 Proxy+Reflect 示例
```

`05-typeScript/202611/` 下的 `.html` 游戏（如闲逸碰胡、2048）为单文件内联脚本，直接用浏览器打开即可，无需构建。

### Node.js / Express 示例

```bash
cd 12-nodejs/202611
npm install
node index.js
```

部分示例也可以直接运行，例如：

```bash
node router.js
npm run recordMiddleware
```

启动后请根据终端输出访问对应的本地地址。不同示例可能使用不同端口，运行前请查看源文件中的 `listen` 配置。

### 静态 HTML 示例

不依赖构建工具的 HTML、CSS 和 JavaScript 示例可以直接用浏览器打开。涉及模块加载、Fetch、ES Module 或跨域请求的示例，建议使用本地静态服务器运行。

例如使用 VS Code 的 Live Server，或在示例目录执行：

```bash
python3 -m http.server 8080
```

## 推荐学习路线

1. **HTML + CSS**：先掌握页面结构、语义化、布局和响应式基础（`02-html`、`03-css`）。
2. **JavaScript**：学习语法、DOM、异步编程、模块化和常见设计模式（`04-javascript`）。
3. **TypeScript**：在 JavaScript 基础上学习类型系统和工程化开发（`05-typeScript`）。
4. **Vue / React**：选择一个框架深入组件、状态管理和路由，再对比另一个框架（`06-vue`、`07-react`）。
5. **工程化**：学习 Vite、monorepo、依赖管理、构建、调试和发布流程（`10_前端工程化`、`11-vite`）。
6. **Node.js**：了解 HTTP、文件系统、Express、中间件和接口开发（`12-nodejs`）。
7. **WebGL / Three.js**：在具备 JavaScript 基础后学习图形渲染和 3D 交互（`08-webgl`、`09-threeJs`）。
8. **面试与项目**：结合 [100_前端面试](./100_前端面试/) 和 [99-泡椒思志项目](./99-泡椒思志项目/) 进行复习和实践。

## 使用约定

- 每个子目录可能是独立示例或独立项目，优先阅读该目录内的说明文件和入口文件。
- 依赖安装应在包含 `package.json` 的目录执行，不要在仓库根目录盲目安装。
- `node_modules`、`dist` 等构建产物和临时文件已被根 `.gitignore` 忽略，不应提交到 Git。
- 示例代码以学习和演示为主，运行前请根据本地 Node.js、浏览器和依赖版本适当调整。
- 新增模块时，建议同步补充目录说明、运行命令和入口文件，并更新本 README 的目录导航。

## 环境建议

- Node.js：建议使用当前维护中的 LTS 版本
- npm / pnpm：与 Node.js 一起安装，或使用项目已有锁文件对应的包管理器（`10_前端工程化/渡一课程/02_monorepo` 使用 pnpm）
- 浏览器：建议使用最新版 Chrome、Edge 或 Firefox
- 编辑器：推荐使用 VS Code

## 说明

这是一个持续更新的学习型仓库。目录中的部分内容可能存在不同阶段的写法或实验性代码，请以对应示例的实际实现为准。
