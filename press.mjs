const tools = [
  {
    ...{
      id: 'commit-coupling',
      desc: 'Discover file pairs repeatedly changed together. Paste git log --format=COMMIT --name-only output. Shows pairs seen at least twice.',
      input: 'COMMIT\na\nb\nCOMMIT\nb\na\nc',
      group: 'Git',
    },
    fn: (s) => {
      const m = new Map()
      for (const chunk of s.split(/^COMMIT$/m)) {
        const files = [...new Set(chunk.split('\n').filter(Boolean))].sort()
        if (files.length > 250) throw Error('Limit each commit to 250 files')
        files.forEach((a, i) => {
          for (const b of files.slice(i + 1)) {
            const k = a + ' ↔ ' + b
            m.set(k, (m.get(k) || 0) + 1)
          }
        })
      }
      return [...m]
        .filter(([, n]) => n >= 2)
        .sort((a, b) => b[1] - a[1])
        .map(([k, n]) => n + '× ' + k)
        .join('\n')
    },
  },
]

import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
export { tools }
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  try {
    const args = process.argv.slice(2)
    if (args[0] === '--list' || args[0] === '--help') {
      console.log(tools.map((t) => t.id + '  ' + t.desc).join('\n'))
    } else {
      const names =
        tools.length === 1 ? [tools[0].id] : (args.shift() || '').split(',')
      const chain = names.map((n) => tools.find((t) => t.id === n))
      if (chain.includes(undefined) || args.length > 1)
        throw Error('Check arguments with --list')
      let text =
        args[0] === '--demo'
          ? chain[0].input
          : readFileSync(!args.length || args[0] === '-' ? 0 : args[0], 'utf8')
      for (const tool of chain) text = tool.fn(text.replaceAll('\r\n', '\n'))
      process.stdout.write(text + (text.endsWith('\n') || !text ? '' : '\n'))
    }
  } catch (e) {
    console.error(e.message)
    process.exitCode = 1
  }
}
