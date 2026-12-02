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
import type * as vscode from 'vscode'
import { CaptureContributionRegistry } from './capture-contributions'

/** Host-side context supplied when a capture contribution sends a message. */
export interface CaptureMessageContext {
    /** URI of the diagram currently shown in the webview. */
    readonly diagramUri: string
    /** Send a message to this contribution in the diagram webview. */
    postMessage(message: unknown): PromiseLike<boolean>
}

/** A companion extension's webview bundle and its extension-host message handler. */
export interface CaptureContribution {
    /** Stable identifier used to route this contribution's messages. */
    readonly id: string
    /** Extension URI used to resolve the bundle and allow its resources in the webview. */
    readonly extensionUri: vscode.Uri
    /** Bundle path relative to `extensionUri`, e.g. `dist/capture-webview.js`. */
    readonly scriptPath: string
    /** Handle messages sent by the contribution's webview code. */
    readonly onMessage: (message: unknown, context: CaptureMessageContext) => void | Promise<void>
}

/** Public extension API exposed by `kieler.klighd-vscode`. */
export interface KlighdApi {
    /** Version of the companion-extension API. */
    readonly apiVersion: 1
    /** Register a capture contribution and return a disposable registration. */
    registerCaptureContribution(contribution: CaptureContribution): vscode.Disposable
}

/** Context passed to a capture provider running inside a KLighD webview. */
export interface CaptureWebviewContext {
    readonly diagramUri: string
    /** The Sprotty container for the current diagram. */
    readonly container: unknown
    /** Binding identifiers from the base extension's Sprotty runtime. Use these when adding bindings to the container. */
    readonly sprottyTypes: {
        readonly MouseListener: symbol
        readonly KeyListener: symbol
    }
    /** Observe actions after the base extension's Sprotty dispatcher has handled them. */
    onAction(listener: (action: unknown) => void | Promise<void>): vscode.Disposable
    postMessage(message: unknown): void
    onMessage(listener: (message: unknown) => void): vscode.Disposable
    onDiagramChanged(listener: (diagramUri: string) => void): vscode.Disposable
}

/** Callback registered by a companion webview bundle. */
export type CaptureProvider = (context: CaptureWebviewContext) => void | (() => void)

/** API made available to scripts loaded into KLighD's webview. */
export interface CaptureWebviewApi {
    registerProvider(id: string, provider: CaptureProvider): vscode.Disposable
}

/** Create the API object exported to companion extensions. */
export function createKlighdApi(registry: CaptureContributionRegistry): KlighdApi {
    return {
        apiVersion: 1,
        registerCaptureContribution: (contribution) => registry.register(contribution),
    }
}
