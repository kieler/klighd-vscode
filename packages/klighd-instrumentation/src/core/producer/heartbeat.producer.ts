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

import { Producer } from '.'
import { Collector } from '../collector'
import { InteractionEvent } from '../event'
import { Clock } from '../time'

export interface HeartbeatEvent extends InteractionEvent {
    type: 'heartbeat'
}

export class HeartbeatProducer implements Producer {
    private disposed = false

    private intervalHandler: ReturnType<typeof setInterval> | null = null

    constructor(
        private readonly clock: Clock,
        private readonly collector: Collector,
        private readonly heartbeatIntervalMs: number
    ) {
        this.intervalHandler = setInterval(() => {
            this.tick()
        }, this.heartbeatIntervalMs)
        this.tick()

        // If we're not in a browser contect (e.g. CLI / tests) make sure this
        // timer is not keeping the event loop running unnecessarily (a.k.a. mark it as "unimportant").
        if (typeof this.intervalHandler === 'object' && 'unref' in this.intervalHandler) {
            this.intervalHandler.unref()
        }
    }

    tick(): void {
        if (this.disposed) {
            return
        }

        this.collector.collect({
            schemaVersion: 1,
            type: 'heartbeat',
            occurredAt: this.clock.now(),
            data: {},
        } satisfies HeartbeatEvent)
    }

    dispose(): void {
        if (this.disposed) {
            return
        }

        this.disposed = true
        if (this.intervalHandler) {
            clearInterval(this.intervalHandler)
            this.intervalHandler = null
        }
    }
}
