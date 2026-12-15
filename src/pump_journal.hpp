#pragma once
#include "circulation_policy.hpp"
#include <array>
#include <cstddef>
#include <cstdio>

namespace pump_journal {
enum class Kind:uint8_t { decision, unavailable, connected, observed, command, confirmed, unconfirmed, settings };
struct Entry {
    uint64_t uptime_ms=0, sensor_age_ms=UINT64_MAX;
    uint32_t sequence=0, epoch=0, revision=0;
    float temperature=NAN;
    int16_t lower=0,upper=0;
    int8_t observed=-1;
    Kind kind=Kind::decision;
    circulation::Mode mode=circulation::Mode::off;
    circulation::Decision decision;
    bool sensor_fresh=false;
    char detail[112]{};
};
// Dedicated RAM journal: UART diagnostic traffic cannot evict pump events.
// No account data; no flash writes on the relay-control path.
struct Journal {
    static constexpr size_t capacity=96;
    std::array<Entry,capacity> entries{};
    size_t head=0,count=0;
    uint32_t sequence=0;
    void add(Entry entry,const char *detail="") {
        entry.sequence=++sequence;
        std::snprintf(entry.detail,sizeof(entry.detail),"%s",detail);
        if(count==capacity){head=(head+1)%capacity;--count;}
        entries[(head+count++)%capacity]=entry;
    }
    const Entry &at(size_t index)const{return entries[(head+index)%capacity];}
};
inline const char *name(Kind kind) {
    switch(kind){
    case Kind::decision:return "decision";
    case Kind::unavailable:return "unavailable";
    case Kind::connected:return "connected";
    case Kind::observed:return "observed";
    case Kind::command:return "command";
    case Kind::confirmed:return "confirmed";
    case Kind::unconfirmed:return "unconfirmed";
    case Kind::settings:return "settings";
    }
    return "unknown";
}
}
