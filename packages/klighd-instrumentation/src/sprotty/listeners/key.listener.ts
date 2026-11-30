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
import { KeyListener, SModelElementImpl } from 'sprotty'
import { Action } from 'sprotty-protocol'

import { SprottyProducer } from '../sprotty.producer'

/* global KeyboardEvent */

@injectable()
export class SprottyKeyListener extends KeyListener {
    constructor(@inject(SprottyProducer) private readonly producer: SprottyProducer) {
        super()
    }

    override keyDown(target: SModelElementImpl, event: KeyboardEvent): Action[] {
        this.producer.key('keyDown', target, event)
        return super.keyDown(target, event)
    }

    override keyUp(target: SModelElementImpl, event: KeyboardEvent): Action[] {
        this.producer.key('keyUp', target, event)
        return super.keyUp(target, event)
    }
}
