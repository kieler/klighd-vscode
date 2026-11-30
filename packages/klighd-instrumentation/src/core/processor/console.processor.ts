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

import { Processor } from '.'
import type { SequencedInteractionEvent } from '../collector'

/**
 * Very simple processor that just outputs all events into the browser console.
 * Should only be used during development / debugging.
 */
export class ConsoleProcessor implements Processor {
    process(event: SequencedInteractionEvent): void {
        // eslint-disable-next-line no-console
        console.log(event)
    }
}
