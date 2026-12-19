#pragma once
#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <cmath>

namespace plum {
// The common 12-parameter thermostat layout. ecoMAX860P3-O with ecoSTER
// 1.21.27 adds three trailing fields per slot; retain its wire stride so a
// write to T2 cannot be addressed as if the older 12-field layout were used.
constexpr unsigned thermostat_parameters = 12;
constexpr uint8_t thermostat_sizes[] = {1,2,2,1,1,1,1,1,1,2,2,2};
constexpr unsigned thermostat_extended_parameters = 15;
constexpr uint8_t thermostat_extended_sizes[] = {1,2,2,1,1,1,1,1,1,2,2,2,2,1,1};
constexpr const char *thermostat_names[] = {"mode","party_target_temp","holidays_target_temp",
    "correction","away_timer","airing_timer","party_timer","holidays_timer","hysteresis",
    "day_target_temp","night_target_temp","antifreeze_target_temp"};
inline int thermostat_temperature_index(unsigned position) {
    switch(position) { case 2:return 9; case 3:return 10; case 5:return 1; case 6:return 2; default:return -1; }
}
inline int thermostat_active_index(unsigned mode) {
    switch(mode) { case 1:return 10; case 2:return 9; case 5:return 1; case 6:return 2; case 7:return 11; default:return -1; }
}
// Command 93 addresses the complete parameter block, not a local field inside
// one thermostat.  The P3 / ecoSTER 1.21.27 frame has a 15-field stride, so
// T2 day temperature is address 25 (10 + 1 * 15), not address 10 of T1.
inline int thermostat_parameter_address(unsigned wire_index,unsigned slot,unsigned wire_parameters) {
    if(wire_index==0||wire_index>thermostat_parameters||slot>=8||
       (wire_parameters!=thermostat_parameters&&wire_parameters!=thermostat_extended_parameters))return -1;
    const unsigned address=wire_index+slot*wire_parameters;
    return address<=255?static_cast<int>(address):-1;
}
struct ThermostatValue { uint16_t value=0, low=0, high=0; bool present=false; };
struct ThermostatSettings {
    unsigned slots=0,wire_parameters=thermostat_parameters;
    ThermostatValue profile;
    ThermostatValue values[8][thermostat_parameters]{};
};
// ecoMAX can keep broadcasting live temperatures while returning an unavailable
// parameter cache. A 93 write can leave a day setpoint in this cache without
// reaching the thermostat; zero limits must never authorize another write.
inline bool thermostat_empty_cache(const ThermostatSettings &settings,unsigned slot) {
    if(slot>=settings.slots||slot>=8)return false;
    const auto &v=settings.values[slot];
    if(!v[0].present||v[0].value!=0||v[0].low!=0||v[0].high!=255)return false;
    for(unsigned i=1;i<thermostat_parameters;++i) {
        if(!v[i].present||v[i].low||v[i].high)return false;
        if(v[i].value&&(i!=9||v[i].value<100||v[i].value>350))return false;
    }
    return true;
}
// A cached parameter echo is not evidence that an active room target changed.
constexpr uint64_t thermostat_readback_timeout_ms=45000;
struct ThermostatReadback {
    unsigned matched=0;
    uint64_t parameter_ms=0,sensor_ms=0;
    void reset(){matched=0;parameter_ms=sensor_ms=0;}
    unsigned observe(bool active,double requested,double stored,double effective,
                     uint64_t parameter_sample,uint64_t sensor_sample,uint64_t sent) {
        if(!std::isfinite(requested)||!std::isfinite(stored)||std::fabs(stored-requested)>=0.0001||
           parameter_sample<=sent||(active&&(!std::isfinite(effective)||
           std::fabs(effective-requested)>=0.0001||sensor_sample<=sent))) {reset();return 0;}
        if(parameter_sample>parameter_ms&&(!active||sensor_sample>sensor_ms)) {
            ++matched;parameter_ms=parameter_sample;sensor_ms=sensor_sample;
        }
        return matched;
    }
};
enum class ThermostatSync { invalid, pending, ready };
inline ThermostatSync thermostat_sync(const ThermostatSettings &settings,unsigned slot,double mode,double target,double measured) {
    if(slot>=settings.slots||slot>=8||!std::isfinite(mode)||mode<0||mode>7||std::floor(mode)!=mode||
       !std::isfinite(target)||!std::isfinite(measured))return ThermostatSync::invalid;
    const auto &values=settings.values[slot];const auto &raw_mode=values[0];
    const int active=thermostat_active_index(static_cast<unsigned>(mode));
    if(!raw_mode.present||raw_mode.low!=0||raw_mode.high!=7||(raw_mode.value&127)>7||
       (active>=0&&!values[active].present))return ThermostatSync::invalid;
    if((raw_mode.value&127)!=mode||(active>=0&&std::fabs(values[active].value/10.0-target)>=0.0001))return ThermostatSync::pending;
    return ThermostatSync::ready;
}
inline bool decode_thermostats(const uint8_t *data, size_t size, ThermostatSettings &out) {
    out={};
    if(!data || size<6 || data[0]!=0 || data[1]!=0) return false;
    auto read=[](const uint8_t *p,unsigned width) -> uint16_t { return width==2?p[0]|(p[1]<<8):p[0]; };
    auto triple=[&](const uint8_t *p,unsigned width,bool mode,ThermostatValue &v) {
        v.value=read(p,width); v.low=read(p+width,width); v.high=read(p+width*2,width);
        unsigned absent=width==2?65535:255;
        v.present=!(v.value==absent && v.low==absent && v.high==absent);
        unsigned value=mode?(v.value&127):v.value;
        return !v.present || (v.low<=value && value<=v.high);
    };
    struct Layout { unsigned parameters,bytes; const uint8_t *sizes; };
    const Layout layouts[]={{thermostat_parameters,17,thermostat_sizes},
                            {thermostat_extended_parameters,21,thermostat_extended_sizes}};
    for(const auto &layout:layouts) {
        if(data[2]<layout.parameters+1 || (data[2]-1)%layout.parameters) continue;
        unsigned slots=(data[2]-1)/layout.parameters;
        if(slots>8 || size!=6+slots*layout.bytes*3) continue;
        ThermostatSettings next; next.slots=slots; next.wire_parameters=layout.parameters;
        if(!triple(data+3,1,false,next.profile)) continue;
        size_t at=6; bool complete=true;
        for(unsigned slot=0;slot<slots;++slot) {
            bool valid=true;
            for(unsigned i=0;i<layout.parameters;++i) {
                ThermostatValue decoded;
                if(!triple(data+at,layout.sizes[i],i==0,decoded))valid=false;
                if(i<thermostat_parameters) next.values[slot][i]=decoded;
                at+=layout.sizes[i]*3;
            }
            if(!valid&&!thermostat_empty_cache(next,slot)) {complete=false;break;}
        }
        if(complete) {out=next;return true;}
    }
    return false;
}
inline bool thermostat_self_test() {
    if(thermostat_temperature_index(5)!=1||thermostat_temperature_index(6)!=2||
       thermostat_temperature_index(2)!=9||thermostat_temperature_index(3)!=10||
       thermostat_temperature_index(1)!=-1||thermostat_active_index(0)!=-1||
       thermostat_active_index(5)!=1||thermostat_active_index(6)!=2||
       thermostat_parameter_address(10,0,15)!=10||thermostat_parameter_address(10,1,15)!=25||
       thermostat_parameter_address(10,2,15)!=40||thermostat_parameter_address(10,1,12)!=22||
       thermostat_parameter_address(13,1,15)!=-1) return false;
    // Captured RESPONSE_THERMOSTAT_PARAMETERS 220; two unused slots are all FF.
    const uint8_t prefix[]={0,0,37,255,255,255,2,0,7,231,0,100,0,94,1,212,0,100,0,94,1,
        109,60,140,6,1,60,4,1,60,57,1,60,16,1,60,6,2,50,220,0,100,0,94,1,
        7,1,100,0,94,1,231,0,50,0,44,1};
    uint8_t bytes[160]; std::fill_n(bytes,sizeof(bytes),255); std::memcpy(bytes,prefix,sizeof(prefix));
    ThermostatSettings out;
    if(!decode_thermostats(bytes,159,out) || out.slots!=3 || out.values[0][9].value!=220 ||
       out.values[0][10].value!=263 || out.values[1][0].present || out.profile.present) return false;
    for(size_t n=0;n<159;++n) if(decode_thermostats(bytes,n,out)) return false;
    if(decode_thermostats(bytes,160,out)) return false;
    bytes[1]=1; if(decode_thermostats(bytes,159,out)) return false; bytes[1]=0;
    bytes[2]=38; if(decode_thermostats(bytes,159,out)) return false; bytes[2]=37;
    bytes[6]=133; if(!decode_thermostats(bytes,159,out) || out.values[0][0].value!=133) return false;
    bytes[6]=8; if(decode_thermostats(bytes,159,out)) return false; bytes[6]=2;
    bytes[39]=99; if(decode_thermostats(bytes,159,out)) return false;
    // Captured ecoMAX860P3-O / ecoSTER 1.21.27 response: 15 fields per slot.
    const uint8_t extended_prefix[]={0,0,46,255,255,255,2,0,7,255,255,255,255,255,255,
        149,0,100,0,94,1,100,60,140,255,255,255,9,1,60,255,255,255,10,1,60,5,2,50,
        220,0,100,0,94,1,232,0,100,0,94,1,90,0,50,0,44,1,228,0,100,0,94,1,3,1,60,5,1,60};
    uint8_t extended[195]; std::fill_n(extended,sizeof(extended),255); std::memcpy(extended,extended_prefix,sizeof(extended_prefix));
    if(!decode_thermostats(extended,sizeof(extended),out)||out.slots!=3||out.wire_parameters!=15||
       out.values[0][0].value!=2||out.values[0][9].value!=220||out.values[0][10].value!=232||
       out.values[0][11].value!=90||thermostat_sync(out,0,2,22,23.61)!=ThermostatSync::ready)return false;
    extended[2]=45; if(decode_thermostats(extended,sizeof(extended),out))return false;
    return true;
}
}
