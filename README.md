# KLighD for the web

The repository contains multiple projects that use web technologies to visualize
[KLighD](https://github.com/kieler/KLighD) generated diagrams.

## Packages

This repository contains a [monorepo](https://en.wikipedia.org/wiki/Monorepo) for different KLighD
related, web-based packages. The packages are separated in two types:

- Packages that produce **usable applications** are placed in the `applications` folder.
- Packages that serve as **library code** are placed in the `packages` folder.

| Package name                                                        | Type        | Description                                                                                                                                                              |
| :------------------------------------------------------------------ | :---------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [@kieler/klighd-core](./packages/klighd-core)                       | library     | Core package to visualize KLighD generated diagrams. Based on [Sprotty](https://github.com/eclipse/sprotty).                                                             |
| [@kieler/klighd-interactive](./packages/klighd-interactive)         | library     | Support module for `klighd-core` to interactively apply constraints to the diagram.                                                                                      |
| [@kieler/klighd-cli](./applications/klighd-cli)                     | application | CLI and web-server to visualize diagrams in the browser using klighd-core`.                                                                                              |
| [klighd-vscode](./applications/klighd-vscode)                       | application | Visual Studio Code extension that uses `klighd-core` to add diagram support to VS Code. Should be used by other extensions to visualize their KLighD generated diagrams. |
| [KLighD Telemetry](./applications/klighd-vscode-telemetry)          | application | Optional companion extension that captures and uploads interactions with KLighD diagrams. Requires `klighd-vscode`.                                                         |

## KlighD Release Mapping

| klighd-vscode | KlighD |
| ------------- | ------ |
| 0.1.0–0.2.1   | 2.1.0  |
| 0.3.0–0.4.2   | 2.2.0  |
| 0.5.0-0.6.0   | 3.0.2  |
| 0.7.0-0.8.1   | 3.1.0  |

Moreover, the default branches of both repositories should be compatible but might experience regression.

## Contributing

### Requirements

Development of this project requires [Node.js _v24_ or newer](https://nodejs.org) and
[yarn _v1.x_](https://classic.yarnpkg.com/).

Developing the `klighd-vscode` extension requires an extension that has a dependency on
`klighd-vscode` and provides a language client with [KLighD](https://github.com/kieler/KLighD)
synthesis capabilities. A good candidate for development is the `kieler.keith-vscode`
([under development](https://git.rtsys.informatik.uni-kiel.de/projects/KIELER/repos/keith/browse?at=cfr/monorepo-restructure))
extension.

Furthermore, development of the `klighd-cli` requires a language server with
[KLighD](https://github.com/kieler/KLighD) synthesis capabilities. The server can either be started
separately, using a socket for communication, or placed as a jar named `language-server.jar` in the
_applications/klighd-cli_ folder.

#### Disclaimer

Developing a language server that uses [KLighD](https://github.com/kieler/KLighD) to fulfill all
requirements to be usable with these applications is no easy task. Until the distribution of
[KLighD](https://github.com/kieler/KLighD) and documentation about building your own language server
is improved, feel free to seek advice from a member of the KIELER working group.

An example for a simple language server with KLighD synthesis support can be found
[here](https://github.com/kieler/osgiviz/tree/master/plugins/de.cau.cs.kieler.osgiviz.language.server).
Configuration for the build process using Maven Tycho can be found
[here](https://github.com/kieler/osgiviz/tree/master/build/de.cau.cs.kieler.osgiviz.language.server.cli).
The VS Code extension for this language server can be found
[here](https://github.com/kieler/osgiviz/tree/master/extension/osgiviz).

### Scripts

> All scripts that are available at the monorepo root. Run a script with `yarn <script>`. More
> specific scripts may be provided by each package.

| Script name | Description                                                                                                                                 |
| :---------- | :------------------------------------------------------------------------------------------------------------------------------------------ |
| clean       | Removes all build results in each package.                                                                                                  |
| lint        | Runs eslint in all packages to identify style problems.                                                                                     |
| build       | Builds all packages for production.                                                                                                         |
| watch       | Builds all packages for development in watch mode.                                                                                          |
| package     | Builds applications and creates their distributable artifacts, including both VS Code extension VSIX files and self-contained CLI binaries. |
| distribute  | Builds and publishes configured application builds. (Script name "publish" is preserved for publishing packages.)                           |

### Developing using the `klighd-cli`

1. Fulfill the requirements above.
1. Run `yarn` in the monorepo root to install all dependencies (if not already done).
1. (only on the first build:) Run `yarn build` to first do a sequential build to link the internal dependencies.
1. Run `yarn watch` in the monorepo root to watch all packages for changes.
1. Run `yarn start` or `yarn socket` in the _applications/klighd-cli_ folder to start a web-server,
   serving the standalone view.
    - `yarn start` uses a `language-server.jar` file placed in the `klighd-cli` folder.
    - `yarn socket` uses a socket connection (default port 5007) to connect to the LS.
1. Navigate to `http://localhost:8000?source=file:///<path-to-diagram-file>` in your browser to
   inspect the standalone view.

### Create self-contained `klighd-cli` binaries

1. Fulfill the requirements above.
1. Run `yarn` in the monorepo root to install all dependencies (if not already done).
1. Run `yarn package`
1. The packaged CLI can be found in _applications/klighd-cli/bin_ with a version for each platform.

The self-contained CLI does not contain a language server to make it more flexible for different
language servers. Run `klighd-{os} -h` for information on how to provide a language server for the
CLI.

### Create a Node.js-only `klighd-cli` package

As an alternative to the self-contained binaries, the CLI can be packaged as a plain npm package
that runs on a locally installed Node.js (v24 or newer).

1. Fulfill the requirements above.
1. Run `yarn` in the monorepo root to install all dependencies (if not already done).
1. Run `yarn build`
1. Run `yarn workspace @kieler/klighd-cli package:node`
1. The package can be found in _applications/klighd-cli/pack_ as `kieler-klighd-cli-<version>.tgz`.

Install it with `npm install -g ./kieler-klighd-cli-<version>.tgz` and run `klighd -h` for usage information.

### Developing using the VS Code extension

We recommend VS Code to develop the VS Code extension to make use of the provided launch tasks. The
following steps have are required to start developing.

1. Fulfill the requirements above.
1. Install all
   [workspace recommended extensions](https://code.visualstudio.com/docs/editor/extension-marketplace#_recommended-extensions).
1. Run `yarn` in the monorepo root to install all dependencies (if not already done).
1. Run the "Launch VS Code Extension" launch configuration. This also runs a task to watch all
   packages.
1. A VS Code instance with the `klighd-vscode` extension should be started.
1. After changes to your files, run the "Reload Window" command in your dev VS Code instance.

### Locally install the VS Code extension

1. Fulfill the requirements above.
1. Run `yarn` in the monorepo root to install all dependencies (if not already done).
1. Run `yarn package`
1. Run `code --install-extension applications/klighd-vscode/klighd-vscode.vsix`

### Locally install KLighD Telemetry

KLighD Telemetry installs separately from the base diagram extension and requires it as an extension
dependency. Capture can start from the diagram controls or automatically, based on the user's setting.

1. Fulfill the requirements above.
1. Run `yarn` in the monorepo root to install all dependencies (if not already done).
1. Run `yarn package` to build and package all monorepo workspaces.
1. Run `code --install-extension applications/klighd-vscode-telemetry/klighd-telemetry.vsix`.
