# klighd-cli

> A CLI and webserver which is capable of displaying KLighD generated diagrams in the browser.

## Requirements

See the [root README](../../README.md) for information about all requirements.

## Scripts

> Scripts that are special to this package. Further, provides all scripts described in the
> [root README](../../README.md).

| Script name | Description                                                                             |
| :---------- | :-------------------------------------------------------------------------------------- |
| start       | Starts the webserver with a `language-server.jar` file as the LS placed in this folder. |
| socket      | Starts the webserver and uses the port 5007 to connect to the LS via a socket.          |

## Developing

See the [root README](../../README.md) for information about developing and packaging the CLI.

## Using the CLI

The CLI (packaged in the bin or pack folder) provides a help page for usage information. Please refer to the
generated help for further information.

### Configuring sidebar options

Pass a JSON file with `--options-config` to control which client-side render options appear in the sidebar and to
override their defaults:

```sh
klighd --options-config ./options.json ./example.elkt
```

The `render` group can define a `whitelist`, a `blacklist`, and `defaults`, keyed by render option IDs:

```json
{
  "render": {
    "whitelist": ["use-smart-zoom", "paper-shadows"],
    "blacklist": ["paper-shadows"],
    "defaults": { "use-smart-zoom": false }
  }
}
```

A whitelist limits which render options are eligible to appear in the sidebar. If you omit it, the usual sidebar
visibility rules apply. Parent categories are included automatically for whitelisted options. A blacklist hides the
listed options, even if they are also whitelisted. Blacklisting a category hides its children. In this example,
Smart Zoom remains available and starts off when there is no saved value, while Paper Shadows is hidden.
Saved values take precedence over configured defaults. Unknown option IDs in `defaults` and invalid default values,
such as numbers outside a slider's range, are ignored with a browser console warning.

To try the configured defaults with a clean slate, open the diagram with `--clear`. This clears the viewer's saved
data for that browser origin, including saved option values. When you open a diagram with `--clear`, the CLI adds
`clearData=true` to the viewer URL. Remove that parameter before reloading if you want to keep subsequent changes.

You can also configure quick actions and keyboard shortcuts in the same file. Both groups accept
`whitelist` and `blacklist`, with the same precedence as render options.

```json
{
  "quickActions": { "blacklist": ["search", "export"] },
  "keyboardShortcuts": { "blacklist": ["search"] }
}
```

Quick action IDs are `search`, `center`, `fit`, `layout`, `refresh`, `export`, and `pin-sidebar`.
The `search` shortcut controls whether Ctrl+F (Cmd+F on macOS) opens diagram search. Disabling it lets
the browser handle the shortcut normally. Configure the button and shortcut independently, or disable
both as in the example above.
While diagram search is open, `search-tags` controls Ctrl+Alt+F and `search-regex` controls Ctrl+Alt+R.
An empty shortcut whitelist disables all three shortcuts.
