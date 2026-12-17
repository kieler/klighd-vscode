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

import { readFile } from 'fs/promises'
import type { OptionsConfiguration } from '@kieler/klighd-core'

/** Reads and validates the optional JSON file that configures sidebar options. */
export async function readOptionsConfiguration(path?: string): Promise<OptionsConfiguration> {
    if (!path) return {}

    const parsed: unknown = JSON.parse(await readFile(path, 'utf8'))
    if (!isRecord(parsed)) {
        throw new Error('Options config must be a JSON object.')
    }

    for (const [group, config] of Object.entries(parsed)) {
        if (!['render', 'quickActions', 'keyboardShortcuts'].includes(group) || !isRecord(config)) {
            throw new Error(`Invalid options config group "${group}".`)
        }
        for (const [key, value] of Object.entries(config)) {
            if (key === 'whitelist' || key === 'blacklist') {
                if (!Array.isArray(value) || !value.every((id) => typeof id === 'string')) {
                    throw new Error(`Options config ${group}.${key} must be an array of option IDs.`)
                }
            } else if (key === 'defaults' && group === 'render') {
                if (!isRecord(value)) {
                    throw new Error(`Options config ${group}.defaults must be an object keyed by option ID.`)
                }
            } else {
                throw new Error(`Unknown options config property "${group}.${key}".`)
            }
        }
    }

    return parsed as OptionsConfiguration
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}
