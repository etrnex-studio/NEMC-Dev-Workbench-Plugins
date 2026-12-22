## 申请类型

- [ ] 新增插件收录
- [ ] 更新已有插件版本
- [ ] 修正插件元数据 / 简介 / 图标 / 标签

## 插件信息

| 字段 | 内容 |
| :--- | :--- |
| 插件 ID | `your-plugin-id` |
| 插件名称 | |
| 版本变化 | `0.1.0`（更新可填 `旧版本 -> 新版本`） |
| 运行层级 (`tier`) | `declarative` / `worker` / `sidecar` |
| 源码仓库 | `owner/repo` |
| GitHub Release 链接 | |
| `.nwplugin` SHA-256 | |

## 变更说明与权限声明

<!-- 简述插件功能或本次版本更新内容；若新增或变更了高敏感权限（如 testing:mcdk-dll、ui:webview、fs:project-read 等），请简要说明用途 -->

## 提交前检查

- [ ] 仅新增或修改 `manifests/<pluginId>.json`，**未手动修改 `dist/registry.v1.json`**（合并后由 CI 自动重建）
- [ ] 仓库中**未包含任何二进制或压缩包产物**（`.nwplugin`、`.dll`、`.zip` 等）
- [ ] `downloadUrl` 指向公开可访问的 GitHub Release 资产，且 `sha256` 为 64 位小写十六进制校验值
- [ ] `trustLevel` 保持 `community`（或保留已有条目原值，不自行篡改）
- [ ] 已本地运行 `node scripts/build-index.mjs --check-only` 通过校验（可选，PR CI 也会自动校验）
