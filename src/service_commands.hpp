#pragma once
#include "pellet_commands.hpp"
#include <cstring>

namespace service_commands {
// Observed from the physical panel's "Kasuj liczniki" operation. No other
// service opcode (including alarm clearing) has an established wire contract.
constexpr uint8_t reset_counters=6;
inline bool confirmed(const char *action,bool confirm,bool reset_confirmed) {
    return action&&!std::strcmp(action,"reset_counters")&&confirm&&reset_confirmed;
}
inline bool write_allowed(const uint8_t *payload,size_t size,uint8_t response) {
    return payload&&size==1&&payload[0]==reset_counters&&response==241;
}
inline bool acknowledged(const uint8_t *bytes,size_t size) {
    return size==10&&pellet_commands::packet(bytes,size,241);
}
}
