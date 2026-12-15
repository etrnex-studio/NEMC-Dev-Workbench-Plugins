import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const CHECK_ONLY = process.argv.includes('--check-only')

const PLUGIN_ID_RE = /^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/
const SHA256_RE = /^[0-9a-f]{64}$/i
const VALID_TIERS = new Set(['declarative', 'worker', 'sidecar'])
const VALID_TRUST = new Set(['official', 'verified', 'community'])
const FORBIDDEN_EXTS = new Set(['.nwplugin', '.dll', '.zip', '.exe', '.so', '.dylib', '.7z', '.tar', '.gz'])

function scanForbiddenFiles(dir) {
  const found = []
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    if (item.name === '.git' || item.name === 'node_modules') continue
    const full = join(dir, item.name)
    if (item.isDirectory()) {
      found.push(...scanForbiddenFiles(full))
    } else if (item.isFile() && FORBIDDEN_EXTS.has(extname(item.name).toLowerCase())) {
      found.push(full)
    }
  }
  return found
}

function validateEntry(raw, fileName) {
  const issues = []
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return ['清单必须为 JSON 对象']
  }
  if (typeof raw.id !== 'string' || !PLUGIN_ID_RE.test(raw.id)) {
    issues.push('id 必须为 3-64 位 kebab-case 标识')
  } else if (`${raw.id}.json` !== fileName) {
    issues.push(`文件名 ${fileName} 必须与 id (${raw.id}) 匹配`)
  }
  if (typeof raw.name !== 'string' || !raw.name.trim()) issues.push('name 不能为空')
  if (typeof raw.version !== 'string' || !raw.version.trim()) issues.push('version 不能为空')
  if (typeof raw.repository !== 'string' || !raw.repository.includes('/')) {
    issues.push('repository 格式应为 owner/repo')
  }
  if (typeof raw.releaseTag !== 'string' || !raw.releaseTag.trim()) {
    issues.push('releaseTag 不能为空')
  }
  if (typeof raw.downloadUrl !== 'string' || !raw.downloadUrl.startsWith('https://')) {
    issues.push('downloadUrl 必须为 https:// URL')
  }
  if (typeof raw.sha256 !== 'string' || !SHA256_RE.test(raw.sha256)) {
    issues.push('sha256 必须为 64 位十六进制字符串')
  }
  if (raw.iconUrl !== undefined && (typeof raw.iconUrl !== 'string' || !raw.iconUrl.startsWith('https://'))) {
    issues.push('iconUrl 必须为 https:// URL')
  }
  if (raw.trustLevel !== undefined && !VALID_TRUST.has(raw.trustLevel)) {
    issues.push('trustLevel 必须为 official、verified 或 community')
  }
  if (!VALID_TIERS.has(raw.tier)) {
    issues.push('tier 必须为 declarative、worker 或 sidecar')
  }
  if (raw.permissions !== undefined && !Array.isArray(raw.permissions)) {
    issues.push('permissions 必须为数组')
  }
  return issues
}

const forbidden = scanForbiddenFiles(ROOT)
if (forbidden.length > 0) {
  console.error('错误：索引仓库禁止存放二进制或压缩包产物：', forbidden)
  process.exit(1)
}

const manifestsDir = join(ROOT, 'manifests')
mkdirSync(manifestsDir, { recursive: true })
const manifestFiles = readdirSync(manifestsDir)
  .filter((name) => name.endsWith('.json'))
  .sort((a, b) => a.localeCompare(b))

const entries = []
let hasError = false

for (const file of manifestFiles) {
  const full = join(manifestsDir, file)
  let parsed
  try {
    parsed = JSON.parse(readFileSync(full, 'utf8'))
  } catch (err) {
    console.error(`解析失败 manifests/${file}:`, err.message)
    hasError = true
    continue
  }
  const issues = validateEntry(parsed, file)
  if (issues.length > 0) {
    console.error(`校验失败 manifests/${file}:`)
    for (const issue of issues) console.error(`  - ${issue}`)
    hasError = true
    continue
  }
  entries.push({
    id: parsed.id,
    name: parsed.name,
    version: parsed.version,
    description: parsed.description ?? '',
    author: parsed.author ?? '',
    repository: parsed.repository,
    releaseTag: parsed.releaseTag,
    downloadUrl: parsed.downloadUrl,
    sha256: parsed.sha256.toLowerCase(),
    ...(parsed.iconUrl ? { iconUrl: parsed.iconUrl } : {}),
    ...(parsed.trustLevel ? { trustLevel: parsed.trustLevel } : {}),
    ...(parsed.signature ? { signature: parsed.signature } : {}),
    tier: parsed.tier,
    permissions: parsed.permissions ?? [],
    ...(Array.isArray(parsed.tags) ? { tags: parsed.tags } : {})
  })
}

if (hasError) process.exit(1)
entries.sort((a, b) => a.id.localeCompare(b.id))

console.log(`元数据校验通过，共 ${entries.length} 个插件条目。`)
if (CHECK_ONLY) process.exit(0)

const outPath = join(ROOT, 'dist', 'registry.v1.json')
mkdirSync(dirname(outPath), { recursive: true })

let generatedAt = new Date().toISOString()
if (existsSync(outPath)) {
  try {
    const prev = JSON.parse(readFileSync(outPath, 'utf8'))
    if (JSON.stringify(prev.entries) === JSON.stringify(entries) && typeof prev.generatedAt === 'string') {
      generatedAt = prev.generatedAt
    }
  } catch {
    // 忽略旧文件解析异常，使用当前时间戳重写
  }
}

const catalog = {
  schemaVersion: 1,
  generatedAt,
  entries
}

writeFileSync(outPath, JSON.stringify(catalog, null, 2) + '\n', 'utf8')
console.log(`已生成 dist/registry.v1.json (${entries.length} 条记录)`)
