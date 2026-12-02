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
import type { Container } from 'inversify'
import { attachCapture } from '@kieler/klighd-instrumentation/vscode-webview'
/* global window */

interface CaptureContext {
    readonly container: unknown
    readonly sprottyTypes: {
        readonly MouseListener: symbol
        readonly KeyListener: symbol
    }
    onAction(listener: (action: unknown) => void): { dispose(): void }
    postMessage(message: unknown): void
    onMessage(listener: (message: unknown) => void): { dispose(): void }
    onDiagramChanged(listener: (diagramUri: string) => void): { dispose(): void }
}

interface CaptureWebviewApi {
    registerProvider(id: string, provider: (context: CaptureContext) => void | (() => void)): { dispose(): void }
}

declare global {
    interface Window {
        klighdCapture: CaptureWebviewApi
    }
}

const contributionId = 'kieler.klighd-vscode-collection'

window.klighdCapture.registerProvider(contributionId, (capture) => {
    // The instrumentation adapter listens for raw message events. The base API
    // unwraps its contribution envelope, so relay replies into that listener.
    const hostMessages = capture.onMessage((message) => {
        window.dispatchEvent(new MessageEvent('message', { data: message }))
    })
    const stopCapture = attachCapture(capture.container as Container, capture, capture.sprottyTypes)
    const diagramChanges = capture.onDiagramChanged(() => stopCapture())

    return () => {
        diagramChanges.dispose()
        hostMessages.dispose()
        stopCapture()
    }
})
