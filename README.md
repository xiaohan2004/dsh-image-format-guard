# DSH 图片格式防护插件

这个插件让模型在流式对话中收到它能处理的图片格式。默认配置匹配 `octops` 连接下的所有模型，处理经 DSH pi-ai 适配器发出的流式请求。

## 安装

在 DSH 的 **Plugins > Add plugin** 中粘贴以下 GitHub 地址。

```text
git+https://github.com/xiaohan2004/dsh-image-format-guard.git
```

也可以用 CLI 安装到 Web profile。

```sh
dsh plugin --profile web add "git+https://github.com/xiaohan2004/dsh-image-format-guard.git"
```

这个地址会在安装时读取仓库默认分支的当前提交。要安装某次发布，可以用对应 [Release](https://github.com/xiaohan2004/dsh-image-format-guard/releases) 里的带标签地址。

本机 Git 使用的 GitHub 凭据需要有此私有仓库的读取权限。通过 GitHub 地址安装时，DSH 会一并安装 `sharp`。

如果还装有带作用域的旧版，请先在插件管理器卸载旧版，再安装此版本。

如果改用本地源码，在解压或克隆后的插件目录运行 `npm ci`，再通过 **Plugins > Add plugin** 选择该目录。

已在 DSH `0.2.2-rc.5` 的 Web profile 验证安装、加载和图片转码。如果你的连接 ID 不是 `octops`，按下文修改 `provider`。

## 图片如何处理

插件会在每次发送请求前，检查本轮和历史消息中即将发送的图片，包括工具返回的截图。它根据实际图片字节识别格式。例如，名为 `export-check.png` 的文件如果实际是 WebP，就按 WebP 处理。

| 准备发送的内容 | 处理方式 |
| --- | --- |
| PNG、JPEG、GIF | 验证图片可解码后，使用原始字节和与格式一致的 MIME 类型发送。 |
| WebP 等其他可解码的静态图片 | 转为 PNG，保留透明度。 |
| 其他可解码的多帧图片 | 转为 GIF。DSH 的普通上传流程会在入库时把动图压成单帧，因此只有送到插件时仍有多帧的图片才能保留动画。 |
| 图片损坏、附件丢失或转码失败 | 只将该图替换为带文件名的文字提示，其余图片和文字继续发送。需要模型查看该图时，可以重新提供。 |

这些处理只作用于本次请求。原附件和会话历史保留，后续可以继续在同一会话里发消息。

## 更换生效模型

在安装目录的 `cordis.patch.yml` 中修改 `config` 下的两项。当前值如下。

```yaml
config:
  provider: octops
  model: '*'
```

`provider` 填 DSH 中的连接 ID，`model` 填该连接下的模型 ID。两项都要精确匹配。`model` 也可以填 `'*'`，表示对 `provider` 连接下的所有模型生效，之后在该连接新增的模型无需改动即自动覆盖。填写具体模型 ID 则只对该模型生效。保存配置后，重新加载插件或重启 DSH，使新设置生效。
