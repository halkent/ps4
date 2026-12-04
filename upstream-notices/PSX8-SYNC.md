# PSX8 synchronization — 2026-12-04

Source: https://github.com/psx8/psx8.github.io/commit/c3b75c258714fdb0857de42f55ec0681780f1987

Updated GoldHEN to v2.4b18.14 for 505, 672, 700, 900, 1300, 1352 and css/latest. Binary files are copied without modification. Retained v2.4b18.10 alternatives.

Integrated the upstream 5.05 offline-cache, payload-loading and older WebKit layout fixes, plus 6.72/9.00 AppCache availability guards. Preserved Halkent branding, firmware checks, navigation and language selection. Updated version-bearing translations and offline resource hashes.

The existing 1400 and hardware-confirmed 1402 integrations use separate afterglow sources and are retained. Their GoldHEN binaries are updated to the upstream v2.4b18.14 binary; PSX8's new combined 1400 host does not replace the existing routes.

Validation covers file integrity, JavaScript syntax and offline resource references. These newly integrated changes have not been tested on a physical PS4.
