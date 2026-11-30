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

import { inject, injectable } from 'inversify'
import { ActionDispatcher, InitializeCanvasBoundsAction } from 'sprotty'
import { Action, GetViewportAction } from 'sprotty-protocol'

import { SprottyProducer } from '../sprotty.producer'

@injectable()
export class SprottyActionDispatcher extends ActionDispatcher {
    constructor(@inject(SprottyProducer) private readonly producer: SprottyProducer) {
        super()
    }

    override async dispatch(action: Action): Promise<void> {
        this.producer.action(action)
        await super.dispatch(action)

        // Whenever an action to initialise the canvas bounds has occurred, we want to "snapshot"
        // the current viewport size.
        if (this.producer.isRecording && action.kind === InitializeCanvasBoundsAction.KIND) {
            await this.request(GetViewportAction.create())
        }
    }
}
