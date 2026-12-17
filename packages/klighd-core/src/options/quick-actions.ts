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

/** Sidebar button labels and descriptions used by the viewer and the CLI configuration reference. */
export const quickActions = {
    search: { label: 'Search diagram', description: 'Show or hide diagram search.' },
    center: { label: 'Center diagram', description: 'Center the diagram in the viewport.' },
    fit: { label: 'Fit to screen', description: 'Toggle automatic fitting of the diagram to the viewport.' },
    layout: { label: 'Layout diagram', description: 'Run the diagram layout again.' },
    refresh: { label: 'Refresh diagram', description: 'Request an updated diagram from the language server.' },
    export: { label: 'Export as SVG', description: 'Export the diagram as an SVG file.' },
    'pin-sidebar': { label: 'Pin Sidebar', description: 'Pin or unpin the sidebar.' },
} satisfies Record<string, { label: string; description: string }>
