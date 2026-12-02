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

export interface KlighdApi {
    readonly apiVersion: 1
    registerCaptureContribution(contribution: CaptureContribution): vscode.Disposable
}

export interface CaptureContribution {
    readonly id: string
    readonly extensionUri: vscode.Uri
    readonly scriptPath: string
    readonly onMessage: (message: unknown, context: CaptureMessageContext) => void | Promise<void>
}

export interface CaptureMessageContext {
    readonly diagramUri: string
    postMessage(message: unknown): PromiseLike<boolean>
}
