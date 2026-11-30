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

import { Collector, SequencedInteractionEvent } from '.'
import { InteractionEvent } from '../event'
import { Processor } from '../processor'

export class SequencingCollector implements Collector {
    private nextSequence: number = 0

    constructor(private readonly processors: Processor[]) {}

    collect(event: InteractionEvent): void {
        // Amend the event by its sequence number
        const sequencedEvent: SequencedInteractionEvent = {
            ...event,
            eventId: crypto.randomUUID(),
            sequence: this.nextSequence,
        }

        // Increment sequence number
        this.nextSequence += 1

        // Call processors synchronously
        this.processors.forEach((processor) => processor.process(sequencedEvent))
    }
}
