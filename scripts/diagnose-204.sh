#!/usr/bin/env bash

// SPDX-FileCopyrightText: 2026 2015-2026 SOF (School Of Freelancing)
//
// SPDX-License-Identifier: GPL-3.0-or-later

# SPDX-License-Identifier: GPL-3.0-or-later
set -u

base_url="${1:-https://schooloffreelancing.com}"
for path in /assets/js/main.js / /8cqd/; do
  result=$(curl -sS -I -o /dev/null -w '%{http_code} %{size_download}' "${base_url}${path}") || {
    printf '%s: curl failed\n' "$path"
    continue
  }
  content_length=$(curl -sS -I "${base_url}${path}" | awk 'BEGIN{IGNORECASE=1} /^Content-Length:/ {gsub("\r", "", $2); print $2; exit}')
  printf '%s: status=%s Content-Length=%s\n' "$path" "${result%% *}" "${content_length:-unknown}"
done
