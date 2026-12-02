# KLighD Diagrams for Visual Studio Code

<figure style="text-align: center;">
<img style="width: 75%;" src="./media/banner.png" alt="Example with a visualized SCChart"/>
<figcaption>Example of the KLighD diagram extension used to visualize a SCChart.</figcaption>
</figure>

## Features

This extension visualizes generated KLighD diagrams for other extensions. Some notable features are:

- Open a diagram for a file in your language
- Export diagrams as SVG
- Interactively explore the visualized diagram

## Requirements

> **This extension is not intended to be used directly!**

Instead, it should be used as a dependency by other extensions to easily support diagram
visualization with KLighD. Your host extension is responsible for configuring a language client,
while the KLighD extension handles everything related to diagrams.

### Disclaimer

Developing a language server for your extension that uses [KLighD](https://github.com/kieler/KLighD)
to fulfill all requirements to be usable with this extension is no easy task. Until the documentation about building your own language
server is improved, feel free to seek advice from a member of the KIELER working group.

An example for a simple language server with KLighD synthesis support can be found
[here](https://github.com/kieler/osgiviz/tree/master/plugins/de.cau.cs.kieler.osgiviz.language.server).
Configuration for the build process using Maven Tycho can be found
[here](https://github.com/kieler/osgiviz/tree/master/build/de.cau.cs.kieler.osgiviz.language.server.cli).
The VS Code extension for this language server can be found
[here](https://github.com/kieler/osgiviz/tree/master/extension/osgiviz).

### Usage in your extension

1. Add an extension dependency to your extension's `package.json`.

```json
    "extensionDependencies": [
        "kieler.klighd-vscode"
    ],
```

2. Notify the KLighD extension about your language client.

```typescript
export async function activate(context: vscode.ExtensionContext) {
    // ... configuring the language client options

    const lsClient = new LanguageClient('Language Server', serverOptions, clientOptions)

    // Inform the KLighD extension about the LS client.
    // The first argument is your language client.
    // The second argument is an array of language file endings
    // that are supported by your LS client.
    await vscode.commands.executeCommand('klighd-vscode.setLanguageClient', lsClient, ['sctx'])

    console.debug('Starting Language Server...')
    lsClient.start()
}
```

3. Configure extension contribution points to open a diagram view for your language.

```json
"contributes": {
    "menus": {
            "editor/title": [
                {
                    "when": "resourceLangId == sctx",
                    "command": "klighd-vscode.diagram.open",
                    "group": "navigation"
                }
            ],
            "editor/context": [
                {
                    "when": "resourceLangId == sctx",
                    "command": "klighd-vscode.diagram.open",
                    "group": "navigation"
                }
            ],
            "explorer/context": [
                {
                    "when": "resourceLangId == sctx",
                    "command": "klighd-vscode.diagram.open",
                    "group": "navigation"
                }
            ]
        }
}
```

### Adding a capture contribution

A companion extension can register a webview bundle with the KLighD extension API. The base extension
loads that bundle into each diagram webview and provides a message bridge to the companion's
extension host. Capture code remains opt-in: the companion decides when to start and stop recording.

The companion should declare `kieler.klighd-vscode` in `extensionDependencies`. Its extension-host
code can register a contribution like this:

```typescript
interface KlighdApi {
    apiVersion: 1
    registerCaptureContribution(contribution: {
        id: string
        extensionUri: vscode.Uri
        scriptPath: string
        onMessage(
            message: unknown,
            context: {
                diagramUri: string
            postMessage(message: unknown): PromiseLike<boolean>
            }
        ): void | Promise<void>
    }): vscode.Disposable
}

const base = vscode.extensions.getExtension<KlighdApi>('kieler.klighd-vscode')
if (!base) {
    throw new Error('KLighD Diagrams is not installed.')
}
const api = await base.activate()
if (api.apiVersion !== 1) {
    throw new Error(`Unsupported KLighD capture API version: ${api.apiVersion}`)
}

context.subscriptions.push(
    api.registerCaptureContribution({
        id: 'kieler.example-collection',
        extensionUri: context.extensionUri,
        scriptPath: 'dist/capture-webview.js',
        onMessage(message, capture) {
            // Handle collection settings, registration, and uploads here.
            // Use capture.postMessage(...) to reply to the webview bundle.
            void message
            void capture.diagramUri
        },
    })
)
```

The bundle is loaded after the KLighD webview bootstrap and registers its provider through
`window.klighdCapture`. The provider receives the current diagram URI, the Sprotty container as an
opaque value, binding identifiers from the base extension's Sprotty runtime, and `postMessage` /
`onMessage` methods for its host bridge, plus `onAction` to observe dispatched Sprotty actions. Use
the supplied binding identifiers when adding services to the container; Sprotty uses symbols that
are local to each bundled copy of the package. The provider can subscribe to `onDiagramChanged` to
stop or update a recording when the webview switches diagrams. Returning a cleanup function stops
the provider when the webview is disposed or the contribution is removed.

For example, the instrumentation package exposes a UI-free VS Code webview adapter at
`@kieler/klighd-instrumentation/vscode-webview`. A companion bundle can pass it the container,
Sprotty binding identifiers, and bridge, then relay host replies into the adapter's message listener.
The adapter returns a controller; the companion owns its capture controls and decides when to call
`start`, `stop`, and `dispose`:

```typescript
import type { Container } from 'inversify'
import { attachCapture } from '@kieler/klighd-instrumentation/vscode-webview'

declare global {
    interface Window {
        klighdCapture: {
            registerProvider(
                id: string,
                provider: (capture: {
                    container: unknown
                    sprottyTypes: {
                        MouseListener: symbol
                        KeyListener: symbol
                    }
                    onAction(listener: (action: unknown) => void | Promise<void>): { dispose(): void }
                    postMessage(message: unknown): void
                    onMessage(listener: (message: unknown) => void): { dispose(): void }
                    onDiagramChanged(listener: (diagramUri: string) => void): { dispose(): void }
                }) => void | (() => void)
            ): { dispose(): void }
        }
    }
}

window.klighdCapture.registerProvider('kieler.example-collection', (capture) => {
    const hostMessages = capture.onMessage((message) => {
        window.dispatchEvent(new MessageEvent('message', { data: message }))
    })
    const recorder = attachCapture(capture.container as Container, capture, capture.sprottyTypes)
    const diagramChanges = capture.onDiagramChanged(() => recorder.stop())
    return () => {
        diagramChanges.dispose()
        hostMessages.dispose()
        void recorder.dispose()
    }
})
```

The API shape is declared in `src/capture-api.ts`; webview-side context and lifecycle behavior are
implemented in `src-webview/capture-contributions.ts`.

### Intercepting Messages

The KLighD diagram extension provides the option to intercept diagram actions that are about to be
sent to the language server. Each action has an identifier named `kind`.

To intercept an action, your extension has to provide an action handler with the following
signature:

```typescript
type ActionHandler = (action: { kind: string }) => Promise<void>
```

To register your action handler with the `klighd-vscode` extension call the following command:

```typescript
// - kind: the action kind that should be intercepted by the handler
// - handler: the action handler that is called for the provided action type.
vscode.commands.executeCommand("klighd-vscode.addActionHandler", kind: string, handler: ActionHandler);
```

### Dispatching Actions

The KLighD diagram extension provides the ability to send an action to the open diagram view that
belongs to the host extension. The action will be handled by the diagram core and potentially sent to
the language server if it is handled that way.

To send an action to a `klighd-vscode` webview, execute the following command:

```typescript
// - action: a valid Sprotty action that is sent to open diagram views.
vscode.commands.executeCommand("klighd-vscode.dispatchAction", action: Action)
```

## Known Issues

- Currently, only at most one extension that depends on `kieler.klighd-vscode` can be activated at
  the same time. This causes problems if a workspace opens multiple files that are handled by
  different KLighD dependent extensions. This issue is tracked
  [here](https://github.com/kieler/klighd-vscode/issues/6).
- See [here](https://github.com/kieler/klighd-vscode/issues) for further issues.
