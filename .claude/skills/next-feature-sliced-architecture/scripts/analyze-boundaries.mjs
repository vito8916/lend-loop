#!/usr/bin/env node
import { readdir, readFile, stat } from 'node:fs/promises'
import { join, relative } from 'node:path'

const target = process.argv[2] ?? 'src'
const root = process.cwd()
const targetRoot = join(root, target)
const violations = []

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  for (const entry of entries) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (['node_modules', '.next', 'dist', 'build', '.git'].includes(entry.name)) continue
      await walk(full)
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      await analyzeFile(full)
    }
  }
}

async function analyzeFile(file) {
  const source = await readFile(file, 'utf8')
  const imports = [...source.matchAll(/(?:import|export)\s+(?:[^'";]+\s+from\s+)?['"]([^'"]+)['"]/g)].map((m) => m[1])
  const rel = relative(root, file)
  const isClient = /^\s*['"]use client['"]/.test(source)

  for (const spec of imports) {
    const normalized = spec.replace(/^@\//, 'src/')

    if (rel.startsWith('src/shared/') && normalized.startsWith('src/features/')) {
      violations.push({ file: rel, import: spec, rule: 'shared must not import features' })
    }

    if (rel.startsWith('src/server/') && normalized.startsWith('src/features/')) {
      violations.push({ file: rel, import: spec, rule: 'server must not import features' })
    }

    if (isClient && normalized.startsWith('src/server/')) {
      violations.push({ file: rel, import: spec, rule: 'client component must not import server' })
    }
  }
}

try {
  await stat(targetRoot)
  await walk(targetRoot)
} catch (error) {
  console.error(`Cannot analyze ${target}: ${error.message}`)
  process.exit(1)
}

if (violations.length === 0) {
  console.log('No obvious boundary violations found.')
  process.exit(0)
}

console.log('Boundary violations found:\n')
for (const violation of violations) {
  console.log(`- ${violation.file}`)
  console.log(`  imports: ${violation.import}`)
  console.log(`  rule: ${violation.rule}`)
}

process.exit(1)
