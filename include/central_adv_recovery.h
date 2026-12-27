// SPDX-License-Identifier: GPL-2.0-or-later
//
// Readout interface for the central advertising recovery record.
// Implemented in central_adv_recovery.c; used by the Studio RPC handler
// in src/studio/adv_recovery_rpc_handler.c.

#pragma once

#include <stdint.h>

struct central_adv_recovery_record {
    uint32_t total_restarts;
    uint32_t total_reconnects;
    uint32_t reported_restarts;
    uint32_t last_unconnected_sec;
    uint32_t last_uptime_sec;
    uint8_t last_profile;
};

/* Copy the current record into *out. Read-only; does not change the
 * reported count or any other state. */
void central_adv_recovery_get_record(struct central_adv_recovery_record *out);
