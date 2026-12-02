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

//@ts-check

'use strict'

const path = require('path')
const webpack = require('webpack')

const shared = {
    resolve: {
        extensions: ['.ts', '.js'],
    },
    module: {
        rules: [
            {
                test: /\.ts$/,
                exclude: /node_modules/,
                use: [
                    {
                        loader: 'ts-loader',
                        options: {
                            onlyCompileBundledFiles: true,
                        },
                    },
                ],
            },
        ],
    },
}

const watchIgnorePlugin = () =>
    new webpack.WatchIgnorePlugin({
        paths: [/\.d\.ts$/],
    })

const extensionConfig = {
    ...shared,
    plugins: [watchIgnorePlugin()],
    name: 'extension',
    target: 'node',
    entry: './src/extension.ts',
    output: {
        filename: 'extension.js',
        path: path.resolve(__dirname, 'dist'),
        libraryTarget: 'commonjs2',
    },
    externals: {
        vscode: 'commonjs vscode',
    },
}

const webviewConfig = {
    ...shared,
    plugins: [watchIgnorePlugin()],
    name: 'webview',
    target: 'web',
    entry: './src-webview/capture.ts',
    output: {
        filename: 'capture-webview.js',
        path: path.resolve(__dirname, 'dist'),
    },
}

module.exports = [extensionConfig, webviewConfig]
