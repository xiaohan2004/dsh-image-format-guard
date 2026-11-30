import { createHash } from 'node:crypto'
import sharp from 'sharp'

const supported = new Map([['png', 'image/png'], ['jpeg', 'image/jpeg'], ['gif', 'image/gif']])

export async function safeVersion(version, signal) {
  signal?.throwIfAborted()
  const input = sharp(version.data, { animated: true, failOn: 'warning' })
  const meta = await input.metadata()
  const originalType = supported.get(meta.format)
  let data = version.data
  let mediaType = originalType
  if (originalType) {
    // A signature alone also matches truncated images. Force a full decode,
    // retaining the original encoded bytes (including all GIF frames) on success.
    await input.stats()
  } else {
    const animated = (meta.pages ?? 1) > 1
    mediaType = animated ? 'image/gif' : 'image/png'
    data = await (animated ? input.gif() : input.png()).toBuffer()
  }
  signal?.throwIfAborted()
  if (data === version.data && mediaType === version.mediaType) return version
  return {
    ...version, data, mediaType, bytes: data.byteLength,
    variantId: 'sha256:' + createHash('sha256').update(mediaType).update(data).digest('hex'),
    width: meta.width, height: meta.pageHeight ?? meta.height, hasAlpha: !!meta.hasAlpha,
  }
}

// Read each retained attachment once. The projected refs belong only to this
// adapter invocation. Other models and concurrent requests retain their own refs.
export async function projectImages(options, getTarget, read, prepared, logger) {
  const entries = new Map()
  for (const message of options.messages) {
    if (message.role !== 'user' && message.role !== 'tool') continue
    for (const block of message.content) {
      if (block.type === 'image' && !block.offloaded && !entries.has(block.attachment.attachmentId)) {
        entries.set(block.attachment.attachmentId, block.attachment)
      }
    }
  }
  if (!entries.size) return options
  const replacements = new Map()
  // Decode sequentially to bound peak raster memory on image-heavy histories.
  for (const [id, ref] of entries) {
    options.signal?.throwIfAborted()
    const target = getTarget(ref)
    try {
      const original = await read(ref, target, options.signal)
      const version = await safeVersion(original, options.signal)
      const projected = { ...ref }
      prepared.set(projected, version)
      replacements.set(id, { attachment: projected })
    } catch (error) {
      options.signal?.throwIfAborted()
      const filename = String(ref.name || id).replace(/[\r\n\t]/g, ' ').slice(0, 180)
      const text = `[图片 ${JSON.stringify(filename)} 读取或转码失败，本次未发送。可重新提供该图。]`
      logger.warn(`image-format-guard: skipped attachment ${id} (${error?.code || error?.name || 'image error'})`)
      replacements.set(id, { text })
    }
  }
  return { ...options, messages: options.messages.map(message => {
    if (message.role !== 'user' && message.role !== 'tool') return message
    if (!message.content.some(block => block.type === 'image' && !block.offloaded)) return message
    return { ...message, content: message.content.map(block => {
      if (block.type !== 'image' || block.offloaded) return block
      const replacement = replacements.get(block.attachment.attachmentId)
      return replacement.attachment ? { ...block, attachment: replacement.attachment }
        : { type: 'text', text: replacement.text }
    }) }
  }) }
}
