# 后端

## 第一步：最小解析与对比核心

`src/comparison/openapi.mjs` 提供 `parseOpenApiJson(source)` 和 `compareOpenApi(before, after)`。
前者接收 JSON 字符串并进行基础结构检查；后者接收解析后的对象，按路径和 HTTP 方法报告 added、removed 或 modified，并保留变更前后的操作对象。
路径按字典序输出；对象键顺序不影响比较，数组顺序仍有意义。样例位于 `tests/fixtures/before.json` 与 `tests/fixtures/after.json`。

## 测试

在仓库根目录运行：`node --test backend/tests/openapi.test.mjs`（Node.js 22，无额外依赖）。测试覆盖样例新增、删除、修改、无变化、键顺序和异常输入。

## 当前边界

仅支持 OpenAPI 3.x JSON；这是基础结构检查，不是完整规范校验，也不解析 YAML。
路径级 `$ref` 会被拒绝；其他引用不展开，组件和路径级共享参数等非操作字段的变化不会单独报告。
操作内容作为整体比较（包括文案变更），尚不提供字段级差异或破坏性判定；前端和持久化尚未实现。

## 第二步：本地 HTTP 对比接口

使用 Node.js 22，在仓库的 `backend` 目录运行 `node server.mjs`。服务仅监听 `127.0.0.1:3000`；按 Ctrl+C 停止。无需安装外部依赖。

向 `POST http://127.0.0.1:3000/compare` 发送 `Content-Type: application/json`；请求体的 `before`、`after` 是两份 OpenAPI JSON 对象，不是文件路径或字符串。

示例请求体：`{"before":{"openapi":"3.0.3","paths":{}},"after":{"openapi":"3.0.3","paths":{}}}`。成功返回 200 和 `{"changes":[]}`；有变更时数组包含 added、removed 或 modified 操作。

错误均返回 JSON `{"error":"..."}`：400 为 JSON 或文档无效，404 为路径不存在，405 为方法不支持，413 为请求体超过 1 MiB，415 为类型不支持，500 为内部对比错误。

在 `backend` 目录运行 `node --test`，执行核心及 HTTP 测试，包括样例对比、相同文档和各类请求错误。
