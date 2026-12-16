<!--
SPDX-FileCopyrightText: 2026 2015-2026 SOF (School Of Freelancing)

SPDX-License-Identifier: GPL-3.0-or-later
-->

import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "school-of-freelancing",
		compatibilityDate: "2026-09-20",
		entrypoint: "src/index.js",
		workersDev: false,
		previewUrls: false,
		observability: {
			logs: {
				enabled: true,
				headSamplingRate: 1,
				invocationLogs: true,
				persist: true,
			},
			enabled: true,
			traces: {
				enabled: true,
				headSamplingRate: 1,
				persist: true,
			},
		},
		assets: {
			htmlHandling: "drop-trailing-slash",
			notFoundHandling: "404-page",
			runWorkerFirst: [
				"/*",
				"!/8cqd",
				"!/8cqd/*",
			],
		},
		domains: [
			"schooloffreelancing.com",
		],
		env: {
			AI: bindings.ai({}),
			AI_RATE_LIMITER: bindings.rateLimit({
				namespace: "1001",
				simple: {
					limit: 10,
					period: 10,
				},
			}),
			ASSETS: bindings.assets(),
		},
	},
});
