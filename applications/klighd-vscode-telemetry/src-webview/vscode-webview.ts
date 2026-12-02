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

/* global window */
import type { Container } from 'inversify'
import { InitializeCanvasBoundsAction, TYPES } from 'sprotty'
import type { ActionDispatcher } from 'sprotty'
import { GetViewportAction } from 'sprotty-protocol'
import type { Action } from 'sprotty-protocol'
import {
    createSprottyModule,
    RealClock,
    SprottyProducer,
    startRecording,
} from '@kieler/klighd-instrumentation'
import type { InitialiseOptions, SprottyBindingTypes } from '@kieler/klighd-instrumentation'

type RequestKind = 'settings' | 'register' | 'batch'

function createHostRequest(api: { postMessage(message: unknown): void }) {
    let nextId = 0
    return function request<T>(kind: RequestKind, data?: object, signal?: AbortSignal, timeoutMs = 15_000): Promise<T> {
        const id = ++nextId
        return new Promise((resolve, reject) => {
            if (signal?.aborted) {
                reject(signal.reason ?? new DOMException('The operation was aborted.', 'AbortError'))
                return
            }

            function cleanup(): void {
                window.clearTimeout(timeout)
                window.removeEventListener('message', receive)
                signal?.removeEventListener('abort', abort)
            }

            function receive(event: MessageEvent): void {
                const reply = event.data
                if (reply?.type !== 'klighdInstrumentation.reply' || reply.id !== id) {
                    return
                }
                cleanup()
                if (reply.error) {
                    reject(new Error(reply.error))
                } else {
                    resolve(reply.result)
                }
            }

            const timeout = window.setTimeout(() => {
                cleanup()
                reject(new Error('The instrumentation request timed out.'))
            }, timeoutMs)
            const abort = () => {
                cleanup()
                reject(signal?.reason ?? new DOMException('The operation was aborted.', 'AbortError'))
            }
            window.addEventListener('message', receive)
            signal?.addEventListener('abort', abort, { once: true })
            try {
                api.postMessage({ type: 'klighdInstrumentation.request', id, kind, data })
            } catch (error) {
                cleanup()
                reject(error)
            }
        })
    }
}

/** Controls recording in a VS Code webview without providing any user interface. */
export interface CaptureController {
    start(options?: Pick<InitialiseOptions, 'rrweb'>): Promise<void>
    stop(): Promise<void>
    dispose(): Promise<void>
}

/** Attaches instrumentation to an existing Sprotty container and returns a UI-free controller. */
export function attachCapture(
    container: Container,
    api: {
        postMessage(message: unknown): void
        onAction(listener: (action: unknown) => void | Promise<void>): { dispose(): void }
    },
    sprottyTypes: SprottyBindingTypes
): CaptureController {
    const producer = new SprottyProducer(new RealClock())
    container.load(createSprottyModule(producer, sprottyTypes, false))
    const actionListener = api.onAction((value) => {
        const action = value as Action
        producer.action(action)
        if (producer.isRecording && action.kind === InitializeCanvasBoundsAction.KIND) {
            requestViewport()
        }
    })
    const request = createHostRequest(api)

    let starting: AbortController | undefined
    let startup: Promise<void> | undefined
    let recording: Awaited<ReturnType<typeof startRecording>> | undefined
    let recordingController: AbortController | undefined
    let disposed = false

    async function stop(): Promise<void> {
        starting?.abort()
        recordingController?.abort()
        await startup?.catch(() => undefined)
        if (recording) {
            const current = recording
            recording = undefined
            recordingController = undefined
            await current.dispose()
        }
    }

    async function start(options: Pick<InitialiseOptions, 'rrweb'> = {}): Promise<void> {
        if (disposed || recording || starting) {
            return
        }
        const controller = new AbortController()
        starting = controller
        const operation = (async () => {
            const settings = await request<InitialiseOptions & { requestTimeoutMs: number }>(
                'settings',
                undefined,
                controller.signal
            )
            controller.signal.throwIfAborted()
            const current = await startRecording({ ...settings, ...options }, producer, {
                databaseName: `klighd-vscode-capture:${settings.apiBaseUrl}`,
                signal: controller.signal,
                httpClient: {
                    async postJson(url, data) {
                        const kind = url.endsWith('/api/register') ? 'register' : 'batch'
                        const response = await request<{ status: number; body: string }>(
                            kind,
                            data,
                            controller.signal,
                            settings.requestTimeoutMs + 5_000
                        )
                        return new Response(response.body || null, { status: response.status })
                    },
                },
            })
            if (controller.signal.aborted) {
                await current.dispose()
                return
            }
            recording = current
            recordingController = controller
            requestViewport()
        })()
        startup = operation
        try {
            await operation
        } catch (error) {
            if (!controller.signal.aborted) {
                throw error
            }
        } finally {
            if (starting === controller) {
                starting = undefined
            }
            if (startup === operation) {
                startup = undefined
            }
        }
    }

    function requestViewport(): void {
        const dispatcher = container.get<ActionDispatcher>(TYPES.IActionDispatcher)
        dispatcher.request(GetViewportAction.create()).catch((error: unknown) => {
            console.error('Could not capture the initial KLighD viewport.', error)
        })
    }

    async function dispose(): Promise<void> {
        if (disposed) {
            return
        }
        disposed = true
        window.removeEventListener('pagehide', onPageHide)
        actionListener.dispose()
        await stop()
    }

    function onPageHide(): void {
        dispose().catch(() => undefined)
    }

    window.addEventListener('pagehide', onPageHide, { once: true })
    return { start, stop, dispose }
}
