import { test } from 'node:test'
import assert from 'node:assert/strict'
import { zipSync, strToU8 } from 'fflate'
import {
  ORBIT_FORMAT,
  ORBIT_FORMAT_VERSION,
  assetBaseName,
  buildOrbitArchive,
  collectAssetReferences,
  parseOrbitArchive,
  rewriteAssetUrls,
  validateProject,
} from '../src/projectFile.ts'
import type { Project } from '../src/types.ts'

function sampleProject(): Project {
  return {
    title: '测试工程',
    activeIndex: 0,
    slides: [
      {
        id: 's1',
        name: '封面',
        templateId: 't1',
        background: 'url("/assets/uploads/1798-bg.jpg") center / cover no-repeat',
        showGrid: false,
        elements: [
          {
            id: 'g1',
            name: '组合',
            type: 'group',
            x: 0,
            y: 0,
            w: 100,
            h: 100,
            rotate: 0,
            opacity: 1,
            locked: false,
            hidden: false,
            children: [
              {
                id: 'img1',
                name: '截图',
                type: 'image',
                imageUrl: '/assets/uploads/1798-shot.png',
                x: 0,
                y: 0,
                w: 100,
                h: 100,
                rotate: 0,
                opacity: 1,
                locked: false,
                hidden: false,
              },
              {
                id: 'img2',
                name: '内置图',
                type: 'image',
                imageUrl: '/assets/ui-main.png',
                x: 0,
                y: 0,
                w: 100,
                h: 100,
                rotate: 0,
                opacity: 1,
                locked: false,
                hidden: false,
              },
            ],
          },
        ],
        stash: [
          {
            id: 'stash1',
            name: '暂存图',
            type: 'image',
            imageUrl: '/assets/uploads/1798-stash.webp',
            x: 0,
            y: 0,
            w: 100,
            h: 100,
            rotate: 0,
            opacity: 1,
            locked: false,
            hidden: false,
          },
        ],
      },
    ],
  }
}

const bytes = (text: string) => strToU8(text)

test('收集嵌套 children、stash 与背景中的素材引用，区分 uploads 与内置素材', () => {
  const refs = collectAssetReferences(sampleProject())
  assert.deepEqual(refs.uploads, [
    '/assets/uploads/1798-bg.jpg',
    '/assets/uploads/1798-shot.png',
    '/assets/uploads/1798-stash.webp',
  ])
  assert.deepEqual(refs.builtin, ['/assets/ui-main.png'])
})

test('.orbit 打包→解包：project.json / assets / manifest 完整，内置素材不打包', () => {
  const project = sampleProject()
  const refs = collectAssetReferences(project)
  const files: Record<string, Uint8Array> = {}
  for (const url of refs.uploads) files[url] = bytes('data:' + url)
  const { zip, manifest } = buildOrbitArchive(project, files, {
    appVersion: '4.0.0',
    exportedAt: '2026-12-23T00:00:00.000Z',
  })
  assert.equal(manifest.format, ORBIT_FORMAT)
  assert.equal(manifest.formatVersion, ORBIT_FORMAT_VERSION)
  assert.equal(manifest.appVersion, '4.0.0')
  assert.equal(manifest.exportedAt, '2026-12-23T00:00:00.000Z')
  assert.equal(manifest.assets.length, 3)
  assert.ok(manifest.assets.every((a) => a.kind === 'upload' && a.bundled && a.path.startsWith('assets/')))
  assert.equal(manifest.builtinAssets.length, 1)
  assert.equal(manifest.builtinAssets[0].source, '/assets/ui-main.png')
  assert.equal(manifest.builtinAssets[0].bundled, false)

  const parsed = parseOrbitArchive(zip)
  assert.equal(parsed.project.title, '测试工程')
  assert.equal(parsed.project.slides.length, 1)
  assert.equal(parsed.assets.length, 3)
  assert.ok(parsed.assets.some((a) => a.name === '1798-shot.png' && new TextDecoder().decode(a.data) === 'data:/assets/uploads/1798-shot.png'))
  assert.ok(!parsed.assets.some((a) => a.name === 'ui-main.png'))
  assert.equal(parsed.manifest?.builtinAssets[0].source, '/assets/ui-main.png')
  const rawProject = parsed.project as Project & { formatVersion?: number }
  assert.equal(rawProject.formatVersion, ORBIT_FORMAT_VERSION)
})

test('同名不同 URL 的素材在包内自动区分，路径重写覆盖嵌套字段与 stash', () => {
  const project = sampleProject()
  project.slides[0].elements[0].children![0].imageUrl = '/assets/uploads/%73hot.png'
  const refs = collectAssetReferences(project)
  const files: Record<string, Uint8Array> = {}
  for (const url of refs.uploads) files[url] = bytes('body:' + url)
  const { zip, manifest } = buildOrbitArchive(project, files)
  const parsed = parseOrbitArchive(zip)
  assert.equal(new Set(manifest.assets.map((a) => a.path)).size, 3)
  assert.equal(manifest.assets[0].name, 'shot.png')
  const mapping: Record<string, string> = {}
  for (const entry of manifest.assets) mapping[entry.source] = '/assets/uploads/new-' + entry.name
  const rewritten = rewriteAssetUrls(parsed.project, mapping)
  assert.equal(rewritten.slides[0].background, 'url("/assets/uploads/new-1798-bg.jpg") center / cover no-repeat')
  assert.equal(rewritten.slides[0].elements[0].children![0].imageUrl, '/assets/uploads/new-shot.png')
  assert.equal(rewritten.slides[0].elements[0].children![1].imageUrl, '/assets/ui-main.png')
  assert.equal(rewritten.slides[0].stash![0].imageUrl, '/assets/uploads/new-1798-stash.webp')
  assert.equal(project.slides[0].elements[0].children![0].imageUrl, '/assets/uploads/%73hot.png')
})

test('损坏、缺少 project.json 与路径穿越的工程包会被拒绝', () => {
  assert.throws(() => parseOrbitArchive(strToU8('not a zip')), /ZIP/)
  const noProject = zipSync({ 'manifest.json': strToU8('{"format":"orbit-project"}') })
  assert.throws(() => parseOrbitArchive(noProject), /project\.json/)
  const traversal = zipSync({ '../evil.txt': strToU8('x'), 'project.json': strToU8(JSON.stringify(sampleProject())) })
  assert.throws(() => parseOrbitArchive(traversal), /不安全/)
  const badProject = zipSync({ 'project.json': strToU8('{"slides":[]}') })
  assert.throws(() => parseOrbitArchive(badProject), /无效/)
  const future = zipSync({
    'project.json': strToU8(JSON.stringify({ ...sampleProject(), formatVersion: 99 })),
  })
  assert.throws(() => parseOrbitArchive(future), /版本过新/)
})

test('缺失素材时打包失败；旧工程 JSON 校验补齐缺省字段', () => {
  const project = sampleProject()
  assert.throws(() => buildOrbitArchive(project, {}), /缺少素材/)
  assert.equal(assetBaseName('/assets/uploads/%E4%B8%AD%E6%96%87.png'), '中文.png')
  assert.equal(assetBaseName('/assets/uploads/../evil.png'), 'evil.png')
  const legacy = validateProject({ slides: [{ elements: [] }], title: '', activeIndex: 0 } as unknown)
  assert.equal(legacy.title, '未命名工程')
  assert.equal(legacy.slides[0].name, '第 1 页')
  assert.equal(legacy.slides[0].background, '#ffffff')
  assert.throws(() => validateProject({ slides: [{ name: 'x' }] }), /格式无效/)
})
