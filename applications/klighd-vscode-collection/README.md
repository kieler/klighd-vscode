# KLighD Collection for Visual Studio Code

KLighD Collection is an optional companion to [KLighD Diagrams](../klighd-vscode). It adds explicit
Start Capture and Stop Capture controls to KLighD diagrams and sends recorded interactions to the
configured Exeter-compatible collection API. Capture controls and opt-in behavior belong to this
companion; the instrumentation package provides the recorder and transport adapter.

Capture is idle until the user starts it from a diagram. Use the `klighdCollection.apiBaseUrl`
setting to choose the collection server. The remaining `klighdCollection.*` settings control request
timeouts, heartbeat events, and upload batching.

Install this extension alongside **KLighD Diagrams**. It declares the base extension as a dependency
and registers its webview contribution through the base extension API. Removing or disabling this
extension removes its contribution from KLighD webviews.

Collected event batches are persisted in the webview's IndexedDB and uploaded while the diagram is
open. Configure the collection endpoint before starting a capture.

## Development

From the monorepo root, run `yarn` and then `yarn workspace klighd-vscode-collection build`. Package
the companion separately with `yarn workspace klighd-vscode-collection package`.
