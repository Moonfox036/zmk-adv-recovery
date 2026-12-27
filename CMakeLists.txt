zephyr_include_directories(include)

if(CONFIG_ZMK_ADV_RECOVERY)
    target_sources(app PRIVATE src/central_adv_recovery.c)

    if(CONFIG_ZMK_ADV_RECOVERY_STUDIO_RPC)
        target_sources(app PRIVATE src/studio/adv_recovery_rpc_handler.c)

        list(APPEND CMAKE_MODULE_PATH ${ZEPHYR_BASE}/modules/nanopb)
        include(nanopb)
        set(NANOPB_GENERATE_CPP_APPEND_PATH TRUE)
        set(NANOPB_GENERATE_CPP_STANDALONE OFF)

        # NOTE: adding to app target directly causes build issues, so we
        # create a library instead (same shape as settings-rpc / watchdog).
        zephyr_library()
        nanopb_generate_cpp(proto_srcs proto_hdrs
                            RELPATH ${CMAKE_CURRENT_SOURCE_DIR}
                            ${CMAKE_CURRENT_SOURCE_DIR}/proto/zmk/adv_recovery/record.proto)
        target_include_directories(${ZEPHYR_CURRENT_LIBRARY} PUBLIC
                                   ${CMAKE_CURRENT_BINARY_DIR})
        target_sources(${ZEPHYR_CURRENT_LIBRARY} PRIVATE
                       ${proto_srcs} ${proto_hdrs})

        target_include_directories(app PUBLIC ${CMAKE_CURRENT_BINARY_DIR}/proto)
        add_dependencies(app ${ZEPHYR_CURRENT_LIBRARY})
    endif()
endif()
