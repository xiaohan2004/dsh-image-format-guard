# Image format guard

Prepares image attachments for streaming requests sent through DSH's pi-ai adapter. It detects the actual image format from the file contents, including for images in conversation history and tool results.

- Valid PNG, JPEG, and GIF files keep their original bytes.
- Other decodable still images, such as WebP, become PNG with transparency preserved. Decodable images that reach the plugin with multiple frames become GIF.
- A missing, damaged, or unconvertible image is replaced with a text notice that names the file. Other images and text are still sent.

Conversion applies only to the outgoing request. Stored attachments and conversation history are preserved.

## Select a connection and model

The bundled `cordis.patch.yml` targets connection ID `octops` and sets `model` to `'*'`, so it matches all models on that connection. Set `provider` to your DSH connection ID and keep `model: '*'` or enter an exact model ID. Reload the plugin or restart DSH after saving.
