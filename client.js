window.__ModuleLoader__.load({
  id: 'dsh-image-format-guard',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const id = 'image-format-guard'
    const example = `- id: image-format-guard
  config:
    provider: my-connection
    model: my-model`
    const messages = {
      zh: {
        title: '图片格式防护',
        status: '状态',
        active: '已启用',
        inactive: '待配置',
        provider: '连接 ID',
        model: '模型 ID',
        allModels: '此连接的所有模型（*）',
        unset: '未填写',
        loading: '正在读取状态…',
        unavailable: '暂时无法读取守卫状态。',
        instructions: '把下面的条目加入当前 profile 的 cordis.patch.yml 顶层列表。已有同 ID 的条目时，直接更新其 config。',
        details: "填写 DSH 中的连接 ID 和模型 ID。model 可写成 '*' 以匹配该连接下的所有模型。保存后重新加载插件或重启 DSH。",
      },
      en: {
        title: 'Image format guard',
        status: 'Status',
        active: 'Active',
        inactive: 'Awaiting configuration',
        provider: 'Connection ID',
        model: 'Model ID',
        allModels: 'All models on this connection (*)',
        unset: 'Unset',
        loading: 'Loading status…',
        unavailable: 'Guard status is currently unavailable.',
        instructions: "Add this entry to the top-level list in the current profile's cordis.patch.yml. If the entry already exists, update its config.",
        details: "Enter the DSH connection and model IDs. Set model to '*' to match every model on that connection. Save, then reload the plugin or restart DSH.",
      },
    }

    function StatusPage({ t }) {
      const [status, setStatus] = React.useState(null)
      const [unavailable, setUnavailable] = React.useState(false)

      React.useEffect(() => {
        const controller = new AbortController()
        async function loadStatus() {
          try {
            const response = await fetch('/dsh-image-format-guard-api/status', { signal: controller.signal })
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            const data = await response.json()
            if (!controller.signal.aborted) setStatus(data)
          } catch {
            if (!controller.signal.aborted) setUnavailable(true)
          }
        }
        void loadStatus()
        return () => controller.abort()
      }, [])

      const rows = status && [
        ['status', t(status.active ? 'active' : 'inactive')],
        ['provider', status.provider || t('unset')],
        ['model', status.model === '*' ? t('allModels') : status.model || t('unset')],
      ]

      return h('section', { style: { maxWidth: '720px' } },
        h('h2', { style: { fontSize: '18px', margin: 0 } }, t('title')),
        rows
          ? h('dl', { style: { display: 'grid', gridTemplateColumns: 'max-content minmax(0, 1fr)', gap: '8px 16px', margin: '16px 0' } },
              rows.map(([key, value]) => h(React.Fragment, { key },
                h('dt', null, t(key)),
                h('dd', { style: { margin: 0, overflowWrap: 'anywhere' } }, value))))
          : h('p', { role: 'status' }, t(unavailable ? 'unavailable' : 'loading')),
        h('p', null, t('instructions')),
        h('pre', { style: { overflowX: 'auto', padding: '12px', background: 'var(--dsw-alias-bg-layer-2)', borderRadius: 'var(--dsw-radius-md)' } },
          h('code', null, example)),
        h('p', null, t('details')))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        for (const [lang, text] of Object.entries(messages)) {
          ctx.effect(() => ctx.locale.register(id, lang, text))
        }
        const t = ctx.locale.bind(id)
        ctx.slots.inject('settings.section', () => ctx.slots.register(
          { name: 'settings.section', id, order: 26, label: () => t('title'), locale: id },
          () => h(StatusPage, { t }),
        ))
      },
    }
  },
})
