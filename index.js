import { createRequire } from 'node:module'
import { dirname, join, isAbsolute } from 'node:path'
import { pathToFileURL } from 'node:url'
import { projectImages } from './images.js'

export const name = 'image-format-guard'
export const inject = ['attachments', 'llm']

async function hostAdapter() {
  // Resolve the very same adapter module used by DSH. CLI and Desktop have
  // different entrypoints. The codec itself is a dependency of this plugin.
  const anchors = [process.argv[1], process.resourcesPath && join(process.resourcesPath, 'app.asar/dsh/index.js'),
    join(dirname(process.execPath), 'resources/app.asar/dsh/index.js')]
  for (const anchor of anchors.filter(path => path && isAbsolute(path))) {
    let path
    try { path = createRequire(anchor).resolve('@deepseek-ai/dsh-llm-pi-ai') }
    catch (error) { if (error.code === 'MODULE_NOT_FOUND') continue; throw error }
    return (await import(pathToFileURL(path).href)).PiAiAdapter
  }
  throw new Error('image-format-guard: cannot locate the installed DSH pi-ai adapter')
}

export async function apply(ctx, config) {
  const provider = typeof config?.provider === 'string' ? config.provider : ''
  const model = typeof config?.model === 'string' ? config.model : ''
  const active = Boolean(provider && model)
  if (active) await installGuard(ctx, provider, model)

  ctx.inject(['webServer'], inner => {
    inner.effect(() => inner.get('webServer').register({
      kind: 'exact',
      path: '/dsh-image-format-guard-api/status',
      resource: async () => Response.json({ active, provider, model }, {
        headers: { 'cache-control': 'no-store' },
      }),
    }))
  })
}

async function installGuard(ctx, targetProvider, targetModel) {
  const adapterType = await hostAdapter()
  const proto = adapterType?.prototype
  const store = ctx.attachments
  const read = store.readImageRequest
  const prepare = proto?.prepareCall
  if (typeof prepare !== 'function' || typeof proto.imageRequestTarget !== 'function' || typeof read !== 'function') {
    throw new Error('image-format-guard: installed DSH adapter does not expose the expected image API')
  }
  const prepared = new WeakMap()
  function guardedRead(ref, target, signal) {
    signal?.throwIfAborted()
    return prepared.has(ref) ? Promise.resolve(prepared.get(ref)) : read.call(this, ref, target, signal)
  }
  async function guardedPrepare(provider, model, signal) {
    const call = await prepare.call(this, provider, model, signal)
    if (provider !== targetProvider || (targetModel !== '*' && model !== targetModel)) return call
    const target = ref => this.imageRequestTarget(provider, model, ref)
    return { ...call, async *stream(options) {
      const request = await projectImages(options, target, read.bind(store), prepared, ctx.logger)
      yield* call.stream(request)
    } }
  }
  ctx.effect(() => {
    store.readImageRequest = guardedRead
    proto.prepareCall = guardedPrepare
    return () => {
      if (store.readImageRequest === guardedRead) store.readImageRequest = read
      if (proto.prepareCall === guardedPrepare) proto.prepareCall = prepare
    }
  })
}
