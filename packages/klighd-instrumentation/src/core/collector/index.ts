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

import type { InteractionEvent } from '../event'

export interface Collector {
    collect<T extends InteractionEvent>(event: T): void
}

/**
 * Extends the "raw" interaction event and amends it with a monotonically increasing
 * event number.
 */
export interface SequencedInteractionEvent extends InteractionEvent {
    /**
     * Monotonically increasing browser-side event order.
     */
    sequence: number

    /**
     * Globally unique ID for the event
     */
    eventId: string
}

export { SequencingCollector } from './sequencing.collector'
