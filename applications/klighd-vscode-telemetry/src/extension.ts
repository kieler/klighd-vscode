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
import { randomUUID } from 'node:crypto'
import * as vscode from 'vscode'
import type { CaptureMessageContext, KlighdApi } from './klighd-diagrams-api'

const baseExtensionId = 'kieler.klighd-vscode'
const contributionId = 'kieler.klighd-vscode-telemetry'
const installationIdKey = 'telemetry.installationId'
const autoStartPromptedKey = 'telemetry.autoStartPrompted'
const defaultApiBaseUrl = 'https://survey.rtsys.informatik.uni-kiel.de'

interface TelemetrySettings {
    apiBaseUrl: string
    stimulusId?: string
    externalSessionId?: string
    requestTimeoutMs: number
    heartbeatIntervalMs: number
    batchUpload: {
        flushIntervalMs: number
        maxEventsPerBatch: number
        minimumRetryDelayMs: number
        maximumRetryDelayMs: number
    }
}

interface CaptureRequest {
    type: 'klighdInstrumentation.request'
    id: number
    kind: 'settings' | 'autoStart' | 'register' | 'batch'
    data?: unknown
}

const settingsByDiagram = new Map<string, TelemetrySettings>()
let pendingInstallationId: Promise<string> | undefined

export async function activate(context: vscode.ExtensionContext): Promise<void> {
    await promptForAutoStart(context)

    const base = vscode.extensions.getExtension<KlighdApi>(baseExtensionId)
    if (!base) {
        throw new Error('KLighD Diagrams must be installed to use KLighD Telemetry.')
    }

    const api = await base.activate()
    if (!api || api.apiVersion !== 1 || typeof api.registerCaptureContribution !== 'function') {
        throw new Error(
            'KLighD Diagrams does not expose capture API version 1. Update KLighD Diagrams and reload the window.'
        )
    }

    context.subscriptions.push(
        api.registerCaptureContribution({
            id: contributionId,
            extensionUri: context.extensionUri,
            scriptPath: 'dist/capture-webview.js',
            onMessage: (message, capture) => handleCaptureMessage(message, capture, context),
        })
    )
}

export function deactivate(): void {
    settingsByDiagram.clear()
}

async function handleCaptureMessage(
    value: unknown,
    capture: CaptureMessageContext,
    context: vscode.ExtensionContext
): Promise<void> {
    if (!isCaptureRequest(value)) {
        return
    }

    let result: unknown
    let failure: string | undefined
    try {
        if (value.kind === 'autoStart') {
            result = vscode.workspace.getConfiguration('klighdTelemetry').get('autoStart', false)
        } else if (value.kind === 'settings') {
            const settings = resolveSettings()
            rememberSettings(capture.diagramUri, settings)
            result = settings
        } else {
            const settings = settingsByDiagram.get(capture.diagramUri)
            if (!settings) {
                throw new Error('Request capture settings again before uploading data.')
            }
            const data = value.kind === 'register' ? await addInstallationId(value.data, context) : value.data
            const response = await fetch(`${settings.apiBaseUrl}/api/${value.kind}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requireObject(data)),
                redirect: 'error',
                signal: AbortSignal.timeout(settings.requestTimeoutMs),
            })
            result = { status: response.status, body: await response.text() }
        }
    } catch (error) {
        failure = error instanceof Error ? error.message : 'The telemetry request failed.'
    }

    await capture.postMessage({
        type: 'klighdInstrumentation.reply',
        id: value.id,
        result,
        error: failure,
    })
}

function resolveSettings(): TelemetrySettings {
    const config = vscode.workspace.getConfiguration('klighdTelemetry')
    const apiBaseUrl = config.get('apiBaseUrl', defaultApiBaseUrl).trim().replace(/\/+$/, '')
    if (!isApiBaseUrl(apiBaseUrl)) {
        throw new Error('Set a valid HTTP(S) API Base URL in KLighD Telemetry settings, then reopen the diagram.')
    }

    const requestTimeoutMs = config.get<number>('requestTimeoutMs', 10_000)
    const settings: TelemetrySettings = {
        apiBaseUrl,
        stimulusId: config.get<string>('stimulusId', '').trim() || undefined,
        externalSessionId: config.get<string>('externalSessionId', '').trim() || undefined,
        requestTimeoutMs,
        heartbeatIntervalMs: config.get<number>('heartbeatIntervalMs', 5_000),
        batchUpload: {
            flushIntervalMs: config.get<number>('batchUpload.flushIntervalMs', 5_000),
            maxEventsPerBatch: config.get<number>('batchUpload.maxEventsPerBatch', 100),
            minimumRetryDelayMs: config.get<number>('batchUpload.minimumRetryDelayMs', 5_000),
            maximumRetryDelayMs: config.get<number>('batchUpload.maximumRetryDelayMs', 60_000),
        },
    }
    assertPositiveInteger(requestTimeoutMs, 'Request Timeout')
    assertPositiveInteger(settings.heartbeatIntervalMs, 'Heartbeat Interval')
    for (const [name, value] of Object.entries(settings.batchUpload)) {
        assertPositiveInteger(value, name)
    }
    if (settings.batchUpload.maximumRetryDelayMs < settings.batchUpload.minimumRetryDelayMs) {
        throw new Error('Maximum Retry Delay must be greater than or equal to Minimum Retry Delay.')
    }
    return settings
}

async function addInstallationId(value: unknown, context: vscode.ExtensionContext): Promise<Record<string, unknown>> {
    const data = requireObject(value)
    let externalParticipantId = context.globalState.get<string>(installationIdKey)
    if (!externalParticipantId) {
        if (!pendingInstallationId) {
            const id = randomUUID()
            pendingInstallationId = Promise.resolve(context.globalState.update(installationIdKey, id))
                .then(() => id)
                .finally(() => {
                    pendingInstallationId = undefined
                })
        }
        externalParticipantId = await pendingInstallationId
    }
    return { ...data, externalParticipantId }
}

function isApiBaseUrl(value: string): boolean {
    try {
        const url = new URL(value)
        return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password && !url.search && !url.hash
    } catch {
        return false
    }
}

function assertPositiveInteger(value: number, label: string): void {
    if (!Number.isSafeInteger(value) || value < 1 || value > 2_147_478_647) {
        throw new Error(`${label} must be a positive integer.`)
    }
}

function isCaptureRequest(value: unknown): value is CaptureRequest {
    if (typeof value !== 'object' || value === null) {
        return false
    }
    const request = value as Record<string, unknown>
    return (
        request.type === 'klighdInstrumentation.request' &&
        typeof request.id === 'number' &&
        Number.isSafeInteger(request.id) &&
        typeof request.kind === 'string' &&
        ['settings', 'autoStart', 'register', 'batch'].includes(request.kind)
    )
}

function requireObject(value: unknown): Record<string, unknown> {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        throw new TypeError('The telemetry request payload must be an object.')
    }
    return value as Record<string, unknown>
}

function rememberSettings(diagramUri: string, settings: TelemetrySettings): void {
    settingsByDiagram.delete(diagramUri)
    settingsByDiagram.set(diagramUri, settings)
    while (settingsByDiagram.size > 32) {
        const oldest = settingsByDiagram.keys().next().value as string | undefined
        if (oldest === undefined) {
            break
        }
        settingsByDiagram.delete(oldest)
    }
}

async function promptForAutoStart(context: vscode.ExtensionContext): Promise<void> {
    if (context.globalState.get<boolean>(autoStartPromptedKey)) {
        return
    }

    const config = vscode.workspace.getConfiguration('klighdTelemetry')
    if (config.inspect<boolean>('autoStart')?.globalValue !== undefined) {
        await context.globalState.update(autoStartPromptedKey, true)
        return
    }

    const choice = await vscode.window.showInformationMessage(
        'When enabled, KLighD Telemetry starts interaction capture and uploads it to the configured collection server whenever you open a diagram. You can stop capture for an individual diagram and change this default at any time in Settings.',
        'Enable by Default',
        'Keep Off by Default'
    )
    if (choice) {
        await config.update('autoStart', choice === 'Enable by Default', vscode.ConfigurationTarget.Global)
    }
    await context.globalState.update(autoStartPromptedKey, true)
}
