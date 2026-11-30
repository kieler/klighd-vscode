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

import { ContainerModule } from 'inversify'
import { TYPES } from 'sprotty'

import { SprottyProducer } from './sprotty.producer'
import { SprottyMouseListener } from './listeners/mouse.listener'
import { SprottyKeyListener } from './listeners/key.listener'
import { SprottyActionDispatcher } from './listeners/action-dispatcher.listener'

export function createSprottyModule(producer: SprottyProducer): ContainerModule {
    return new ContainerModule((bind, _unbind, _isBound, rebind) => {
        bind(SprottyProducer).toConstantValue(producer)

        bind(SprottyMouseListener).toSelf().inSingletonScope()
        bind(TYPES.MouseListener).toService(SprottyMouseListener)

        bind(SprottyKeyListener).toSelf().inSingletonScope()
        bind(TYPES.KeyListener).toService(SprottyKeyListener)

        rebind(TYPES.IActionDispatcher).to(SprottyActionDispatcher).inSingletonScope()
    })
}
