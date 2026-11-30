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

export interface Clock {
    now(): number
}

export class RealClock implements Clock {
    now(): number {
        return Date.now()
    }
}

export class FixedClock implements Clock {
    constructor(private nowMs: number) {}

    now(): number {
        return this.nowMs
    }

    sleep(durationMs: number): void {
        this.nowMs += durationMs
    }
}
