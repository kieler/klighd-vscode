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

/* eslint-disable no-console */
import { expect } from 'chai'
import { describe, it } from 'mocha'

import { ConsoleProcessor } from '../../../src/core/processor/console.processor'

describe('ConsoleProcessor', () => {
    it('writes the complete sequenced event to the console', () => {
        const originalLog = console.log
        const loggedValues: unknown[] = []
        console.log = (...values: unknown[]): void => {
            loggedValues.push(...values)
        }

        try {
            const event = {
                schemaVersion: 1 as const,
                eventId: 'event-4',
                type: 'test',
                occurredAt: 123,
                data: {},
                sequence: 4,
            }
            new ConsoleProcessor().process(event)

            expect(loggedValues).to.deep.equal([event])
        } finally {
            console.log = originalLog
        }
    })
})
