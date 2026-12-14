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

/* global KeyboardEvent */

import { isOptionVisible, type OptionsConfiguration } from './options-configuration'

/** Define diagram feature shortcuts here and invoke them through handleShortcut.
 * Use local key handlers for input navigation such as Escape and arrow keys.
 */
export const keyboardShortcuts = {
    search: { key: 'f', modifier: 'primary', label: 'Ctrl+F / Cmd+F', description: 'Open or focus diagram search.' },
    'search-tags': {
        key: 'f',
        modifier: 'ctrl-alt',
        label: 'Ctrl+Alt+F',
        description: 'Toggle tag search while diagram search is open.',
    },
    'search-regex': {
        key: 'r',
        modifier: 'ctrl-alt',
        label: 'Ctrl+Alt+R',
        description: 'Toggle regex search while diagram search is open.',
    },
} as const

type ShortcutId = keyof typeof keyboardShortcuts

/** Invoke an enabled shortcut on a matching key event and report whether it was handled. */
export function handleShortcut(
    configuration: OptionsConfiguration | undefined,
    id: ShortcutId,
    event: KeyboardEvent,
    action: () => void
): boolean {
    const shortcut = keyboardShortcuts[id]
    const matchesModifier =
        shortcut.modifier === 'primary'
            ? (event.ctrlKey || event.metaKey) && !event.altKey
            : event.ctrlKey && event.altKey && !event.shiftKey
    const key = shortcut.modifier === 'primary' ? event.key.toLowerCase() : event.key
    if (!matchesModifier || key !== shortcut.key || !isOptionVisible(configuration?.keyboardShortcuts, id)) {
        return false
    }

    event.preventDefault()
    action()
    return true
}

export function shortcutTitle(configuration: OptionsConfiguration | undefined, id: ShortcutId, title: string): string {
    return isOptionVisible(configuration?.keyboardShortcuts, id) ? `${title} (${keyboardShortcuts[id].label})` : title
}
