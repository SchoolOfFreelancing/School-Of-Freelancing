// SPDX-License-Identifier: GPL-3.0-or-later

import { defineWranglerConfig } from "wrangler/experimental-config";

export default defineWranglerConfig({
	// Public static files live at the repository root; cloudflare.config.ts
	// defines the Worker asset routing and binding behavior.
	assetsDirectory: ".",
});
