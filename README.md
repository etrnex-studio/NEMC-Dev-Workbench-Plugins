# NEMC-Dev-Workbench-Plugins

NEMC Dev Workbench 官方零后端插件市场元数据索引仓库。

## 仓库规则

- 本仓库**仅存放轻量插件元数据**（`manifests/<pluginId>.json`）与聚合生成的静态索引 `dist/registry.v1.json`。
- **严禁存放任何编译产物或安装包**（`.nwplugin`、`.dll`、`.zip` 等），所有插件安装包均由作者各自仓库的 GitHub Release 托管分发。
- CI 仅做基础 JSON 语法与必填元数据字段校验，保持开放轻量，不设强制签名或代码审查卡口。

## 收录清单格式（`manifests/<pluginId>.json`）

```json
{
  "id": "my-plugin",
  "name": "My Plugin",
  "version": "0.1.0",
  "description": "插件简介",
  "author": "your-name",
  "repository": "owner/repo",
  "releaseTag": "v0.1.0",
  "downloadUrl": "https://github.com/owner/repo/releases/download/v0.1.0/my-plugin-0.1.0.nwplugin",
  "sha256": "<64位小写hex>",
  "iconUrl": "https://raw.githubusercontent.com/owner/repo/main/assets/icon.png",
  "trustLevel": "community",
  "tier": "worker",
  "permissions": ["fs:data"],
  "tags": ["utility"]
}
```

本地重新生成索引：

```bash
node scripts/build-index.mjs
```
