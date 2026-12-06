# Image format guard

Prepares image attachments for streaming requests sent through DSH's pi-ai adapter. It detects the actual image format from the file contents, including for images in conversation history and tool results.

- Valid PNG, JPEG, and GIF files keep their original bytes.
- Other decodable still images, such as WebP, become PNG with transparency preserved. Decodable images that reach the plugin with multiple frames become GIF.
- A missing, damaged, or unconvertible image is replaced with a text notice that names the file. Other images and text are still sent.

Conversion applies only to the outgoing request. Stored attachments and conversation history are preserved.

## Select a connection and model

Add this entry to the top-level list in the installed profile's `cordis.patch.yml`. If the ID is already present, update its `config`.

```yaml
- id: image-format-guard
  config:
    provider: my-connection
    model: my-model
```

Set `provider` to the DSH connection ID and `model` to an exact model ID or `'*'` for all models on that connection. Both fields are required for the guard to take effect. Reload the plugin or restart DSH after saving.

Open **Settings → Image format guard** to see the current status and configured route.
