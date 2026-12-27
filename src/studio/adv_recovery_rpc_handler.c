// SPDX-License-Identifier: GPL-2.0-or-later
//
// Studio custom RPC handler that returns the central advertising
// recovery record (read-only). Registration and request/response
// handling follow the settings-rpc / mouse-gesture-rpc handlers.

#include <stdio.h>
#include <string.h>

#include <pb_decode.h>
#include <pb_encode.h>
#include <zephyr/logging/log.h>

#include <zmk/adv_recovery/record.pb.h>
#include <zmk/studio/custom.h>

#include <central_adv_recovery.h>

LOG_MODULE_DECLARE(zmk, CONFIG_ZMK_LOG_LEVEL);

static struct zmk_rpc_custom_subsystem_meta adv_recovery_meta = {
    ZMK_RPC_CUSTOM_SUBSYSTEM_UI_URLS(
        "https://moonfox036.github.io/zmk-adv-recovery/"),
    .security = ZMK_STUDIO_RPC_HANDLER_UNSECURED,
};

static bool adv_recovery_rpc_handle_request(
    const zmk_custom_CallRequest *raw_request, pb_callback_t *encode_response);

ZMK_RPC_CUSTOM_SUBSYSTEM(moonfox__adv_recovery, &adv_recovery_meta,
                         adv_recovery_rpc_handle_request);

ZMK_RPC_CUSTOM_SUBSYSTEM_RESPONSE_BUFFER(moonfox__adv_recovery,
                                         zmk_adv_recovery_Response);

static void set_error(zmk_adv_recovery_Response *resp, const char *message) {
    zmk_adv_recovery_ErrorResponse err = zmk_adv_recovery_ErrorResponse_init_zero;
    snprintf(err.message, sizeof(err.message), "%s", message);
    resp->which_response_type = zmk_adv_recovery_Response_error_tag;
    resp->response_type.error = err;
}

static bool adv_recovery_rpc_handle_request(
    const zmk_custom_CallRequest *raw_request, pb_callback_t *encode_response) {
    zmk_adv_recovery_Response *resp =
        ZMK_RPC_CUSTOM_SUBSYSTEM_RESPONSE_BUFFER_ALLOCATE(moonfox__adv_recovery,
                                                          encode_response);

    zmk_adv_recovery_Request req = zmk_adv_recovery_Request_init_zero;
    pb_istream_t req_stream = pb_istream_from_buffer(raw_request->payload.bytes,
                                                     raw_request->payload.size);
    if (!pb_decode(&req_stream, zmk_adv_recovery_Request_fields, &req)) {
        LOG_WRN("Failed to decode adv recovery request: %s",
                PB_GET_ERROR(&req_stream));
        set_error(resp, "Failed to decode request");
        return true;
    }

    switch (req.which_request_type) {
    case zmk_adv_recovery_Request_get_record_tag: {
        struct central_adv_recovery_record record;
        central_adv_recovery_get_record(&record);

        zmk_adv_recovery_GetRecordResponse result =
            zmk_adv_recovery_GetRecordResponse_init_zero;
        result.has_record = true;
        result.record.total_restarts = record.total_restarts;
        result.record.total_reconnects = record.total_reconnects;
        result.record.reported_restarts = record.reported_restarts;
        result.record.last_profile = record.last_profile;
        result.record.last_unconnected_sec = record.last_unconnected_sec;
        result.record.last_uptime_sec = record.last_uptime_sec;

        resp->which_response_type = zmk_adv_recovery_Response_get_record_tag;
        resp->response_type.get_record = result;
        return true;
    }
    default:
        LOG_WRN("Unsupported adv recovery request type: %d",
                req.which_request_type);
        set_error(resp, "Unsupported request");
        return true;
    }
}
