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
import { captureControlsBlockSelector, createCaptureControls } from './capture-controls'
/* global window */
/* global document */

interface CaptureContext {
    readonly container: unknown
    readonly sprottyTypes: {
        readonly MouseListener: symbol
        readonly KeyListener: symbol
    }
    onAction(listener: (action: unknown) => void | Promise<void>): { dispose(): void }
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

const contributionId = 'kieler.klighd-vscode-telemetry'
const autoStartRequestId = -1

window.klighdCapture.registerProvider(contributionId, (capture) => {
    // The instrumentation adapter listens for raw message events. The base API
    // unwraps its contribution envelope, so relay replies into that listener.
    const hostMessages = capture.onMessage((message) => {
        window.dispatchEvent(new MessageEvent('message', { data: message }))
    })
    const recorder = attachCapture(capture.container as Container, capture, capture.sprottyTypes)
    const controls = createCaptureControls(document, startCapture, stopCapture)
    const diagramChanges = capture.onDiagramChanged(() => {
        stopCapture()
    })

    requestAutoStart()
        .then((enabled) => (enabled ? startCapture() : undefined))
        .catch((error: unknown) => {
            controls.setState('error', error instanceof Error ? error.message : 'Could not load capture settings.')
        })

    async function startCapture(): Promise<void> {
        controls.setState('pending', 'Starting capture…')
        try {
            await recorder.start({
                rrweb: { blockSelector: captureControlsBlockSelector, maskAllInputs: true },
            })
            controls.setState('recording', 'Recording')
        } catch (error) {
            controls.setState('error', error instanceof Error ? error.message : 'Could not start capture.')
        }
    }

    async function stopCapture(): Promise<void> {
        controls.setState('pending', 'Stopping capture…')
        try {
            await recorder.stop()
            controls.setState('idle', 'Capture idle')
        } catch {
            controls.setState('error', 'Could not finish the capture upload.')
        }
    }

    async function requestAutoStart(): Promise<boolean> {
        return new Promise((resolve, reject) => {
            let listener: { dispose(): void }
            const timeout = window.setTimeout(() => {
                listener.dispose()
                reject(new Error('Could not load the default capture setting.'))
            }, 15_000)
            listener = capture.onMessage((message) => {
                const reply = message as { type?: string; id?: number; result?: unknown; error?: string }
                if (reply?.type !== 'klighdInstrumentation.reply' || reply.id !== autoStartRequestId) {
                    return
                }
                window.clearTimeout(timeout)
                listener.dispose()
                if (reply.error) {
                    reject(new Error(reply.error))
                } else {
                    resolve(reply.result === true)
                }
            })
            capture.postMessage({
                type: 'klighdInstrumentation.request',
                id: autoStartRequestId,
                kind: 'autoStart',
            })
        })
    }

    return () => {
        diagramChanges.dispose()
        hostMessages.dispose()
        controls.dispose()
        recorder.dispose().catch(() => undefined)
    }
})
