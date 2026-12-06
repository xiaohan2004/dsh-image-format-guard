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
        scope: '生效范围',
        configuration: '配置方法',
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
        scope: 'Scope',
        configuration: 'Configuration',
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

    const styles = `
.ifg-settings {
  --ifg-border: var(--dsw-alias-border-l2);
  --ifg-surface: color-mix(in srgb, var(--dsw-alias-label-primary) 4%, var(--dsw-alias-bg-layer-2));
  --ifg-muted: var(--dsw-alias-label-secondary);
  --ifg-radius: var(--dsw-radius-md, 12px);
  box-sizing: border-box;
  display: grid;
  gap: 20px;
  width: 100%;
  max-width: 720px;
  min-width: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 1.5;
}

.ifg-title, .ifg-heading, .ifg-message, .ifg-help { margin: 0; }
.ifg-title { font-size: 18px; font-weight: 600; }
.ifg-heading { font-size: 14px; font-weight: 600; }

.ifg-panel {
  display: grid;
  gap: 14px;
  padding: 16px;
  min-width: 0;
  border: 1px solid var(--ifg-border);
  border-radius: var(--ifg-radius);
}

.ifg-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
}

.ifg-status {
  --ifg-indicator: var(--dsw-alias-label-secondary);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--ifg-surface);
  font-size: 12px;
  font-weight: 500;
}

.ifg-status::before {
  content: '';
  flex: 0 0 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ifg-indicator);
}

.ifg-status[data-active='true'] {
  --ifg-indicator: var(--dsw-alias-state-success-primary, #258450);
  background: color-mix(in srgb, var(--ifg-indicator) 12%, var(--ifg-surface));
}

.ifg-fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
  gap: 10px;
  margin: 0;
}

.ifg-field {
  min-width: 0;
  padding: 10px 12px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--ifg-surface);
}

.ifg-field dt, .ifg-help { color: var(--ifg-muted); }
.ifg-field dt { font-size: 12px; }
.ifg-field dd { margin: 4px 0 0; overflow-wrap: anywhere; }
.ifg-field dd[data-empty='true'], .ifg-message { color: var(--ifg-muted); }

.ifg-configuration { display: grid; gap: 10px; min-width: 0; }
.ifg-help { font-size: 13px; overflow-wrap: anywhere; }
.ifg-example {
  margin: 0;
  padding: 12px 14px;
  overflow-x: auto;
  border: 1px solid var(--ifg-border);
  border-radius: var(--ifg-radius);
  background: var(--ifg-surface);
}

.ifg-settings code {
  font-family: var(--ds-font-family-code, ui-monospace, Consolas, monospace);
  font-size: 13px;
}
`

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

      const fields = status && [
        { key: 'provider', value: status.provider, code: true },
        { key: 'model', value: status.model === '*' ? t('allModels') : status.model, code: status.model !== '*' },
      ]

      return h('section', { className: 'ifg-settings' },
        h('h2', { className: 'ifg-title' }, t('title')),
        h('section', { className: 'ifg-panel' },
          h('div', { className: 'ifg-panel-header' },
            h('h3', { className: 'ifg-heading' }, t('scope')),
            status && h('span', { className: 'ifg-status', 'data-active': status.active, role: 'status' },
              t(status.active ? 'active' : 'inactive'))),
          fields
            ? h('dl', { className: 'ifg-fields' },
                fields.map(({ key, value, code }) => h('div', { className: 'ifg-field', key },
                  h('dt', null, t(key)),
                  h('dd', { 'data-empty': !value }, value ? (code ? h('code', null, value) : value) : t('unset')))))
            : h('p', { className: 'ifg-message', role: 'status' }, t(unavailable ? 'unavailable' : 'loading'))),
        h('section', { className: 'ifg-configuration' },
          h('h3', { className: 'ifg-heading' }, t('configuration')),
          h('p', { className: 'ifg-help' }, t('instructions')),
          h('pre', { className: 'ifg-example' }, h('code', null, example)),
          h('p', { className: 'ifg-help' }, t('details'))))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        for (const [lang, text] of Object.entries(messages)) {
          ctx.effect(() => ctx.locale.register(id, lang, text))
        }
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.plugin = id
          style.textContent = styles
          document.head.appendChild(style)
          return () => style.remove()
        })
        const t = ctx.locale.bind(id)
        ctx.slots.inject('settings.section', () => ctx.slots.register(
          { name: 'settings.section', id, order: 26, label: () => t('title'), locale: id },
          () => h(StatusPage, { t }),
        ))
      },
    }
  },
})
