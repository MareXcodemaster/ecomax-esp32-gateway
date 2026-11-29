#pragma once
#include <cstring>
namespace tapo_connection {
inline bool same_device(const char *identity,const char *host,const char *mac,const char *next_host,const char *next_mac) {
    if(!*identity)return false;
    // A supplied MAC takes precedence over an IP that DHCP may have reassigned.
    return *next_mac?(*mac&&!std::strcmp(mac,next_mac)):!std::strcmp(host,next_host);
}
enum class Gate {ready,busy,on,unconfirmed};
inline Gate replacement(bool armed,bool same,bool in_flight,bool fresh,bool on,bool stopped,bool disconnected) {
    if(in_flight)return Gate::busy;
    // Repair credentials without abandoning the existing device or its rules.
    if(!armed||same)return Gate::ready;
    if(fresh)return on?Gate::on:Gate::ready;
    return stopped&&disconnected?Gate::ready:Gate::unconfirmed;
}
}
