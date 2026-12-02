/*
 * KIELER - Kiel Integrated Environment for Layout Eclipse RichClient
 *
 * http://rtsys.informatik.uni-kiel.de/kieler
 *
 * Copyright 2026 by
 * + Kiel University
 *   + Department of Computer Science
 *     + Real-Time and Embedded Systems Group
 *
 * This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License 2.0 which is available at
 * http://www.eclipse.org/legal/epl-2.0.
 *
 * SPDX-License-Identifier: EPL-2.0
 */
import * as vscode from 'vscode'
import type { SprottyDiagramIdentifier } from 'sprotty-vscode-protocol'
import type { CaptureContribution, CaptureMessageContext } from './capture-api'

const messageType = 'klighd.capture-contribution'
const diagramChangedMessageType = 'klighd.capture-diagram-changed'

interface ManagedWebview {
    panel: vscode.WebviewPanel
    identifier: SprottyDiagramIdentifier
    baseHtml: string
    baseResourceRoots: readonly vscode.Uri[]
    messageSubscription: vscode.Disposable
    disposeSubscription: vscode.Disposable
}

/** Tracks companion contributions and injects their bundles into KLighD webviews. */
export class CaptureContributionRegistry implements vscode.Disposable {
    private readonly contributions = new Map<string, CaptureContribution>()

    private readonly webviews = new Set<ManagedWebview>()

    register(contribution: CaptureContribution): vscode.Disposable {
        validateContribution(contribution)
        if (this.contributions.has(contribution.id)) {
            throw new Error(`A KLighD capture contribution named "${contribution.id}" is already registered.`)
        }
        this.contributions.set(contribution.id, contribution)
        for (const webview of this.webviews) {
            this.updateWebview(webview)
        }

        let disposed = false
        return {
            dispose: () => {
                if (disposed) {
                    return
                }
                disposed = true
                if (this.contributions.get(contribution.id) === contribution) {
                    this.contributions.delete(contribution.id)
                    for (const webview of this.webviews) {
                        this.updateWebview(webview)
                    }
                }
            },
        }
    }

    attach(panel: vscode.WebviewPanel, identifier: SprottyDiagramIdentifier): void {
        const baseResourceRoots = panel.webview.options.localResourceRoots ?? []
        const managed: ManagedWebview = {
            panel,
            identifier,
            baseHtml: panel.webview.html,
            baseResourceRoots,
            messageSubscription: panel.webview.onDidReceiveMessage((message: unknown) => {
                this.handleMessage(managed, message)
            }),
            disposeSubscription: panel.onDidDispose(() => this.detach(managed)),
        }
        this.webviews.add(managed)
        this.updateWebview(managed)
    }

    dispose(): void {
        for (const webview of this.webviews) {
            webview.messageSubscription.dispose()
            webview.disposeSubscription.dispose()
        }
        this.webviews.clear()
        this.contributions.clear()
    }

    private detach(webview: ManagedWebview): void {
        this.webviews.delete(webview)
        webview.messageSubscription.dispose()
        webview.disposeSubscription.dispose()
    }

    private updateWebview(webview: ManagedWebview): void {
        const contributions = [...this.contributions.values()]
        const roots = uniqueUris([
            ...webview.baseResourceRoots,
            ...contributions.map((contribution) =>
                vscode.Uri.joinPath(contribution.extensionUri, ...contribution.scriptPath.split('/').slice(0, -1))
            ),
        ])
        webview.panel.webview.options = {
            ...webview.panel.webview.options,
            localResourceRoots: roots,
        }

        const scripts = contributions
            .map((contribution) => {
                const uri = vscode.Uri.joinPath(contribution.extensionUri, ...contribution.scriptPath.split('/'))
                const source = escapeHtml(webview.panel.webview.asWebviewUri(uri).toString())
                const id = escapeHtml(contribution.id)
                return `<script data-klighd-capture-contribution="${id}" src="${source}"></script>`
            })
            .join('\n')
        const html = scripts ? webview.baseHtml.replace('</body>', `${scripts}\n</body>`) : webview.baseHtml
        if (webview.panel.webview.html !== html) {
            webview.panel.webview.html = html
        }
    }

    private handleMessage(webview: ManagedWebview, value: unknown): void {
        if (isDiagramChangedMessage(value)) {
            webview.identifier = { ...webview.identifier, uri: value.uri }
            return
        }
        if (!isContributionMessage(value)) {
            return
        }
        const contribution = this.contributions.get(value.contributionId)
        if (!contribution) {
            return
        }
        if (typeof value.diagramUri === 'string' && value.diagramUri !== webview.identifier.uri) {
            webview.identifier = { ...webview.identifier, uri: value.diagramUri }
        }
        const context: CaptureMessageContext = {
            diagramUri: webview.identifier.uri,
            postMessage: (message) =>
                webview.panel.webview.postMessage({
                    type: messageType,
                    contributionId: contribution.id,
                    payload: message,
                }),
        }
        Promise.resolve()
            .then(() => contribution.onMessage(value.payload, context))
            .catch((error: unknown) => {
                console.error(
                    `KLighD capture contribution "${contribution.id}" failed to handle a webview message.`,
                    error
                )
            })
    }
}

function isDiagramChangedMessage(value: unknown): value is { type: string; uri: string } {
    if (typeof value !== 'object' || value === null) {
        return false
    }
    const message = value as Record<string, unknown>
    return message.type === diagramChangedMessageType && typeof message.uri === 'string'
}

function validateContribution(contribution: CaptureContribution): void {
    if (!/^[a-z0-9][a-z0-9.-]*$/.test(contribution.id)) {
        throw new TypeError('Capture contribution IDs must use lowercase letters, digits, dots, and hyphens.')
    }
    if (!contribution.extensionUri || typeof contribution.scriptPath !== 'string' || !contribution.scriptPath.trim()) {
        throw new TypeError('A capture contribution requires an extension URI and relative script path.')
    }
    if (
        contribution.scriptPath.startsWith('/') ||
        contribution.scriptPath.includes('\\') ||
        contribution.scriptPath.split('/').some((part) => part === '..' || part === '.')
    ) {
        throw new TypeError('Capture contribution script paths must stay within the contributing extension.')
    }
    if (typeof contribution.onMessage !== 'function') {
        throw new TypeError('A capture contribution requires an onMessage handler.')
    }
}

function isContributionMessage(
    value: unknown
): value is { contributionId: string; diagramUri?: string; payload: unknown } {
    if (typeof value !== 'object' || value === null) {
        return false
    }
    const message = value as Record<string, unknown>
    return (
        message.type === messageType &&
        typeof message.contributionId === 'string' &&
        'payload' in message &&
        (message.diagramUri === undefined || typeof message.diagramUri === 'string')
    )
}

function uniqueUris(uris: vscode.Uri[]): vscode.Uri[] {
    const seen = new Set<string>()
    return uris.filter((uri) => {
        const key = uri.toString()
        if (seen.has(key)) {
            return false
        }
        seen.add(key)
        return true
    })
}

function escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
        switch (character) {
            case '&':
                return '&amp;'
            case '<':
                return '&lt;'
            case '>':
                return '&gt;'
            case '"':
                return '&quot;'
            case "'":
                return '&#39;'
            default:
                return character
        }
    })
}
