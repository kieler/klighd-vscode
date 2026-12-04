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
import { TYPES } from 'sprotty'

interface CaptureWebviewContext {
    readonly diagramUri: string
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

type CaptureProvider = (context: CaptureWebviewContext) => void | (() => void)

interface CaptureWebviewApi {
    registerProvider(id: string, provider: CaptureProvider): { dispose(): void }
}

const messageType = 'klighd.capture-contribution'

declare global {
    interface Window {
        klighdCapture: CaptureWebviewApi
    }
}

interface Registration {
    provider: CaptureProvider
    dispose?: () => void
}

interface ActiveContext {
    container: unknown
    diagramUri: string
    sprottyTypes: CaptureWebviewContext['sprottyTypes']
    postMessage: (message: unknown) => void
    diagramChangedListeners: Set<(diagramUri: string) => void>
}

let activeContext: ActiveContext | undefined
const registrations = new Map<string, Registration>()

export const captureWebviewApi: CaptureWebviewApi = {
    registerProvider(id, provider) {
        if (!/^[a-z0-9][a-z0-9.-]*$/.test(id)) {
            throw new TypeError('Capture contribution IDs must use lowercase letters, digits, dots, and hyphens.')
        }
        if (typeof provider !== 'function') {
            throw new TypeError('A capture provider must be a function.')
        }
        if (registrations.has(id)) {
            throw new Error(`A KLighD capture provider named "${id}" is already registered.`)
        }
        const registration: Registration = { provider }
        registrations.set(id, registration)
        if (activeContext) {
            activateRegistration(id, registration, activeContext)
        }

        let disposed = false
        return {
            dispose() {
                if (disposed) {
                    return
                }
                disposed = true
                try {
                    registration.dispose?.()
                } finally {
                    registrations.delete(id)
                }
            },
        }
    },
}

/** Starts registered providers for a diagram and stops their old instances when it changes. */
export function attachCaptureProviders(
    container: unknown,
    diagramUri: string,
    postMessage: (message: unknown) => void
): void {
    stopCaptureProviders()
    activeContext = {
        container,
        diagramUri,
        sprottyTypes: {
            MouseListener: TYPES.MouseListener,
            KeyListener: TYPES.KeyListener,
        },
        postMessage,
        diagramChangedListeners: new Set(),
    }
    activateCaptureProviders(activeContext)
}

export function updateCaptureProviderDiagram(diagramUri: string): void {
    if (!activeContext || activeContext.diagramUri === diagramUri) {
        return
    }
    activeContext.diagramUri = diagramUri
    for (const listener of activeContext.diagramChangedListeners) {
        try {
            listener(diagramUri)
        } catch (error) {
            console.error('A KLighD capture provider failed while handling a diagram change.', error)
        }
    }
}

export function detachCaptureProviders(): void {
    stopCaptureProviders()
    activeContext = undefined
}

function activateRegistration(id: string, registration: Registration, context: ActiveContext): void {
    try {
        registration.dispose = registration.provider(createContextForProvider(id, context)) || undefined
    } catch (error) {
        console.error(`KLighD capture provider "${id}" failed to attach.`, error)
    }
}

function activateCaptureProviders(context: ActiveContext): void {
    for (const [id, registration] of registrations) {
        activateRegistration(id, registration, context)
    }
}

function stopCaptureProviders(): void {
    for (const registration of registrations.values()) {
        try {
            registration.dispose?.()
        } catch (error) {
            console.error('A KLighD capture provider failed while stopping.', error)
        } finally {
            registration.dispose = undefined
        }
    }
}

function createContextForProvider(id: string, context: ActiveContext): CaptureWebviewContext {
    return {
        get diagramUri() {
            return context.diagramUri
        },
        container: context.container,
        sprottyTypes: context.sprottyTypes,
        onAction: (listener) => registerSprottyActionListener(context.container, listener),
        postMessage: (message) =>
            context.postMessage({
                type: messageType,
                contributionId: id,
                diagramUri: context.diagramUri,
                payload: message,
            }),
        onMessage(listener) {
            const receive = (event: MessageEvent) => {
                const message = event.data
                if (
                    typeof message === 'object' &&
                    message !== null &&
                    (message as Record<string, unknown>).type === messageType &&
                    (message as Record<string, unknown>).contributionId === id
                ) {
                    listener((message as Record<string, unknown>).payload)
                }
            }
            window.addEventListener('message', receive)
            return { dispose: () => window.removeEventListener('message', receive) }
        },
        onDiagramChanged(listener) {
            context.diagramChangedListeners.add(listener)
            return { dispose: () => context.diagramChangedListeners.delete(listener) }
        },
    }
}

interface ActionDispatcher {
    dispatch(action: unknown): Promise<void>
}

const actionListeners = new WeakMap<object, Set<(action: unknown) => void | Promise<void>>>()

function registerSprottyActionListener(
    container: unknown,
    listener: (action: unknown) => void | Promise<void>
): { dispose(): void } {
    const get = (container as { get?: (serviceIdentifier: symbol) => ActionDispatcher } | undefined)?.get
    if (typeof get !== 'function') {
        throw new TypeError('The KLighD Sprotty container does not provide service lookup.')
    }
    const dispatcher = get.call(container, TYPES.IActionDispatcher)
    let listeners = actionListeners.get(dispatcher)
    if (!listeners) {
        listeners = new Set()
        const dispatch = dispatcher.dispatch.bind(dispatcher)
        dispatcher.dispatch = async (action) => {
            await dispatch(action)
            await Promise.all(
                [...listeners!].map(async (actionListener) => {
                    try {
                        await actionListener(action)
                    } catch (error) {
                        console.error('A KLighD capture action listener failed.', error)
                    }
                })
            )
        }
        actionListeners.set(dispatcher, listeners)
    }
    listeners.add(listener)
    return {
        dispose: () => listeners!.delete(listener),
    }
}
