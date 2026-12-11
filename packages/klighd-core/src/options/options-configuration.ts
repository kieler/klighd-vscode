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

/** Controls which entries are enabled by ID. */
export interface OptionVisibilityConfiguration {
    /** When present, only these option IDs are shown in the sidebar. */
    whitelist?: string[]

    /** These option IDs are hidden even when they are also whitelisted. */
    blacklist?: string[]
}

export interface OptionGroupConfiguration extends OptionVisibilityConfiguration {
    /** Values to use as the initial and reset defaults, keyed by option ID. */
    defaults?: Record<string, unknown>
}

/** Configuration for client-side diagram controls. */
export interface OptionsConfiguration {
    render?: OptionGroupConfiguration
    quickActions?: OptionVisibilityConfiguration
    keyboardShortcuts?: OptionVisibilityConfiguration
}

/** Returns whether a configured entry is enabled. A blacklist wins over a whitelist. */
export function isOptionVisible(configuration: OptionVisibilityConfiguration | undefined, id: string): boolean {
    if (configuration?.blacklist?.includes(id)) {
        return false
    }
    return configuration?.whitelist === undefined || configuration.whitelist.includes(id)
}

/** Returns whether a default override exists, including for values such as `false`, zero, or null. */
export function hasOptionDefault(configuration: OptionGroupConfiguration | undefined, id: string): boolean {
    return configuration?.defaults !== undefined && Object.prototype.hasOwnProperty.call(configuration.defaults, id)
}
