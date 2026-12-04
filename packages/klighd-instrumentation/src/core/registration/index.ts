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

import { HttpClient } from '../http'

export async function registerSession(
    httpClient: HttpClient,
    apiBaseUrl: string,
    stimulusId: string | undefined,
    externalParticipantId: string | null,
    externalSessionId: string | null
): Promise<{ sessionId: string }> {
    const response = await httpClient.postJson(`${apiBaseUrl}/api/register`, {
        ...(stimulusId ? { stimulusId } : {}),
        externalParticipantId,
        externalSessionId,
    })

    if (!response.ok) {
        // Todo: add logging and pass on information from `responseData`
        throw new Error('Could not register with server.')
    }

    const responseData = (await response.json()) as { sessionId: string }

    return { sessionId: responseData.sessionId }
}
