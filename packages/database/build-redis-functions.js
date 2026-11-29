import { readdir, readFile, stat, writeFile } from 'fs/promises'
import { join } from 'path'

async function concatLuaScripts(sourceDir, targetFile) {
  const sourceFiles = await readdir(sourceDir, { recursive: true })
  const luaScripts = []

  for (const fileName of sourceFiles.sort()) {
    if (fileName === '.gitkeep') {
      continue
    }

    const filePath = join(sourceDir, fileName)
    const fileStat = await stat(filePath)

    if (!fileStat.isFile()) {
      continue
    }

    const fileBody = await readFile(filePath, 'utf8')

    luaScripts.push(fileBody)
  }

  const targetBody = luaScripts.join('\n')

  await writeFile(targetFile, targetBody, 'utf8')
}

async function buildTypescript(sourceFile, targetFile) {
  const luaScripts = await readFile(sourceFile, 'utf8')

  const encodedBlob =
    Buffer.from(luaScripts, 'utf8')
      .toString('base64')
      .match(/.{1,76}/g)
      ?.join('\n') ?? ''

  const targetBody = `// Auto-generated file. Do not edit manually!

const REDIS_FUNCTIONS = \`
${encodedBlob}
\`

/**
 * @category none
 * @internal
 */
export function redisFunctions(): string {
  return Buffer.from(REDIS_FUNCTIONS, 'base64').toString('utf-8')
}
`
  await writeFile(targetFile, targetBody, 'utf8')
}

try {
  await concatLuaScripts('./redis-functions', './redis-functions.lua')

  await buildTypescript('./redis-functions.lua', './src/redis-functions.ts')
} catch (error) {
  console.error(error)

  process.exit(1)
}
