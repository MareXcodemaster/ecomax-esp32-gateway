#include "protocol.hpp"
#include "protocol_fixtures.hpp"
#include "sensor_decoder.hpp"
#include "sensor_fixtures.hpp"
#include "identity_guard.hpp"
#include "advanced_menu.hpp"
#include "pellet_commands.hpp"
#include "service_commands.hpp"
#include "thermostat_decoder.hpp"
#include "network_name.hpp"
#include "wifi_retry.hpp"
#include "update_manifest.hpp"
#include <string>
#include <cassert>
#include <cstdio>
#include <vector>
void access_tests();
void diagnostics_tests();
void diagnostic_storage_tests();
void panel_sync_tests();
void compatibility_tests();
void remote_menu_language_tests();
void controller_profile_tests();
void menu_catalog_tests();
void settings_journal_tests();
void circulation_tests();
void tailnet_tests();
void boiler_clock_tests();
void schedule_run_tests();

int main() {
    {
        uint8_t ack[]={0x68,0x0a,0,0,0x45,0xfc,0x2c,0xf1,0x06,0x16};
        assert(service_commands::acknowledged(ack,sizeof(ack)));
        for(unsigned n=0;n<sizeof(ack);++n)assert(!service_commands::acknowledged(ack,n));
        ack[4]=80;assert(!service_commands::acknowledged(ack,sizeof(ack)));ack[4]=69;
        ack[8]^=1;assert(!service_commands::acknowledged(ack,sizeof(ack)));
        for(unsigned n=0;n<256;++n){const uint8_t code[]={static_cast<uint8_t>(n)};assert(service_commands::write_allowed(code,1,241)==(n==6));}
        assert(!service_commands::write_allowed(nullptr,1,241));
        assert(service_commands::confirmed("reset_counters",true,true));
        assert(!service_commands::confirmed("reset_counters",false,true));
        assert(!service_commands::confirmed("reset_counters",true,false));
        assert(!service_commands::confirmed("clear_alarms",true,true));
        puts("PASS service action: captured counter ACK, truncations, corruption, confirmation and unknown opcode rejection");
    }
    schedule_run_tests();
    tailnet_tests();
    boiler_clock_tests();
    diagnostic_storage_tests();
    panel_sync_tests();
    remote_menu_language_tests();
    controller_profile_tests();
    menu_catalog_tests();
    circulation_tests();
    settings_journal_tests();
    for(const auto &entry:advanced_menu::definitions) {
        assert(advanced_menu::known(entry.index));
        assert(advanced_menu::matches(entry.index,entry.unit,entry.multiplier,entry.offset,0,entry.maximum));
        assert(!advanced_menu::matches(entry.index,entry.unit,entry.multiplier,entry.offset+1,0,entry.maximum));
        assert(!advanced_menu::matches(entry.index,entry.unit,entry.multiplier,entry.offset,0,entry.maximum+1));
        assert(!advanced_menu::matches(entry.index,entry.unit,entry.multiplier,entry.offset,NAN,entry.maximum));
    }
    assert(!advanced_menu::known(6)&&!advanced_menu::known(164));
    assert(!advanced_menu::matches(999,31,0,1,0,1));
    assert(advanced_menu::confirmed(false,false,false));
    assert(!advanced_menu::confirmed(true,false,false));
    assert(!advanced_menu::confirmed(true,true,false));
    assert(!advanced_menu::confirmed(true,false,true));
    assert(advanced_menu::confirmed(true,true,true));
    puts("PASS advanced menu: nine exact wire contracts and explicit confirmation");
    {
        uint8_t command[3]{};
        assert(pellet_commands::point(100,command)&&command[2]==0);
        assert(pellet_commands::point(0,command)&&command[2]==1);
        assert(!pellet_commands::point(50,command));
        assert(pellet_commands::write_allowed(command,3,240));
        command[1]=141;assert(!pellet_commands::write_allowed(command,3,240));command[1]=140;
        command[2]=2;assert(!pellet_commands::write_allowed(command,3,240));
        uint8_t frame[546]{};frame[0]=0x68;frame[1]=546&255;frame[2]=546>>8;frame[4]=69;frame[7]=225;
        frame[8]=178;frame[430]=2;frame[432]=2;frame[545]=0x16;
        auto checksum=[&](){frame[544]=0;for(unsigned i=0;i<544;++i)frame[544]^=frame[i];};
        checksum();assert(pellet_commands::configuration(frame,546));
        frame[430]=0;checksum();assert(!pellet_commands::configuration(frame,546));
        frame[430]=2;frame[4]=80;checksum();assert(!pellet_commands::configuration(frame,546));
        assert(!pellet_commands::configuration(frame,545));
        uint8_t ack[]={0x68,10,0,0,69,0xfc,0x2c,240,7,0x16};
        assert(pellet_commands::acknowledged(ack,10));ack[8]^=1;assert(!pellet_commands::acknowledged(ack,10));
        puts("PASS pellet points: exact 100/0 mapping, neutral configuration, strict ACK and malformed-frame rejection");
    }
    {
        plum::ThermostatSettings empty;empty.slots=3;
        empty.values[0][0]={0,0,255,true};
        for(unsigned i=1;i<plum::thermostat_parameters;++i)empty.values[0][i]={0,0,0,true};
        assert(plum::thermostat_empty_cache(empty,0));
        assert(!plum::thermostat_empty_cache(empty,1)&&!plum::thermostat_empty_cache(empty,8));
        empty.values[0][9]={228,100,350,true};assert(!plum::thermostat_empty_cache(empty,0));
        // Captured empty cache after an ACK: the stored day target changed,
        // but all its limits stayed zero and the live target did not change.
        uint8_t bytes[159];std::fill_n(bytes,sizeof(bytes),255);
        bytes[0]=bytes[1]=0;bytes[2]=37;std::fill_n(bytes+6,51,0);bytes[8]=255;
        plum::ThermostatSettings decoded;
        assert(plum::decode_thermostats(bytes,sizeof(bytes),decoded)&&plum::thermostat_empty_cache(decoded,0));
        bytes[39]=230;
        assert(plum::decode_thermostats(bytes,sizeof(bytes),decoded)&&plum::thermostat_empty_cache(decoded,0));
        assert(plum::thermostat_sync(decoded,0,2,22.8,22.4)==plum::ThermostatSync::invalid);
        for(size_t n=0;n<sizeof(bytes);++n)assert(!plum::decode_thermostats(bytes,n,decoded));
        bytes[39]=99;assert(!plum::decode_thermostats(bytes,sizeof(bytes),decoded));
        bytes[39]=95;bytes[40]=1;assert(!plum::decode_thermostats(bytes,sizeof(bytes),decoded));
        bytes[39]=230;bytes[40]=0;bytes[8]=7;assert(!plum::decode_thermostats(bytes,sizeof(bytes),decoded));bytes[8]=255;
        bytes[24]=1;assert(!plum::decode_thermostats(bytes,sizeof(bytes),decoded));
        plum::ThermostatReadback readback;
        assert(readback.observe(true,23,23,22.8,110,110,100)==0); // Cache echo alone.
        assert(readback.observe(true,23,23,23,100,110,100)==0); // Old parameter read.
        assert(readback.observe(true,23,23,23,110,100,100)==0); // Old sensor read.
        assert(readback.observe(true,23,23,23,110,110,100)==1);
        assert(readback.observe(true,23,23,23,120,110,100)==1); // Same sensor frame.
        assert(readback.observe(true,23,23,23,110,120,100)==1); // Same parameter read.
        assert(readback.observe(true,23,23,23,120,120,100)==2);
        assert(readback.observe(true,23,23,22.8,130,130,100)==0);
        assert(readback.observe(true,23,23,NAN,140,140,100)==0);
        assert(readback.observe(false,23,23,NAN,150,0,100)==1); // Inactive preset.
        readback.reset();unsigned delayed=0;
        for(uint64_t elapsed=500;elapsed<plum::thermostat_readback_timeout_ms&&delayed<2;elapsed+=500){
            delayed=readback.observe(true,23,23,elapsed<20000?23.9:23,100+elapsed,100+elapsed,100);
            if(elapsed<20000)assert(delayed==0); // Actual room target can lag the cache ACK.
        }
        assert(delayed==2);
        plum::ThermostatSettings settings;settings.slots=3;
        settings.values[0][0]={2,0,7,true};settings.values[0][9]={219,100,350,true};
        using Sync=plum::ThermostatSync;
        assert(plum::thermostat_sync(settings,0,2,21.8999996185,21.5)==Sync::ready);
        settings.values[1][0]={2,0,7,true};settings.values[1][9]={230,100,350,true};
        assert(plum::thermostat_sync(settings,1,2,23,22.4)==Sync::ready);
        assert(plum::thermostat_sync(settings,0,2,22,21.5)==Sync::pending);
        assert(plum::thermostat_sync(settings,0,1,21.9,21.5)==Sync::invalid);
        settings.values[0][10]={263,100,350,true};
        assert(plum::thermostat_sync(settings,0,1,26.3,21.5)==Sync::pending);
        settings.values[0][0].value=130;
        assert(plum::thermostat_sync(settings,0,2,21.9,21.5)==Sync::ready);
        for(double mode:{static_cast<double>(NAN),8.0,2.5})assert(plum::thermostat_sync(settings,0,mode,21.9,21.5)==Sync::invalid);
        assert(plum::thermostat_sync(settings,0,2,NAN,21.5)==Sync::invalid);
        assert(plum::thermostat_sync(settings,0,2,21.9,NAN)==Sync::invalid);
        assert(plum::thermostat_sync(settings,3,2,21.9,21.5)==Sync::invalid);
        settings.values[0][0].low=1;assert(plum::thermostat_sync(settings,0,2,21.9,21.5)==Sync::invalid);
        puts("PASS thermostat preflight: matching values, delayed sensor, changed mode, missing data and invalid layout");
    }
    assert(wifi_retry::delay(0)==1000&&wifi_retry::delay(1)==1000);
    assert(wifi_retry::delay(2)==2000&&wifi_retry::delay(3)==4000);
    assert(wifi_retry::delay(4)==8000&&wifi_retry::delay(5)==15000);
    assert(wifi_retry::delay(1000)==15000);
    assert(update_manifest::newer("0.7.0","0.7.0-beta.3"));
    assert(update_manifest::newer("0.10.0","0.9.9"));
    assert(update_manifest::newer("0.7.0-beta.4","0.7.0-beta.3"));
    assert(update_manifest::newer("0.7.0-beta.10","0.7.0-beta.9"));
    assert(!update_manifest::newer("0.7.0-beta.9","0.7.0-beta.10"));
    assert(!update_manifest::newer("0.7.0-beta.4","0.7.0"));
    assert(!update_manifest::newer("0.7.0-beta.4","0.7.0-beta.4"));
    assert(!update_manifest::newer("0.7.0-beta.8","0.7.0-beta.8"));
    assert(!update_manifest::newer("0.7.0-beta.7","0.7.0-beta.8"));
    assert(update_manifest::newer("0.7.0-beta.9","0.7.0-beta.8"));
    assert(!update_manifest::newer("0.7.0","0.7.0"));
    assert(!update_manifest::newer("0.6.99","0.7.0"));
    update_manifest::Version version;
    for(const auto *bad: {"", "0", "0.7", "0.7.0.1", "01.7.0", "65536.0.0", "0.7.0-beta", "0.7.0+test"})
        assert(!update_manifest::version(bad,version,true));
    assert(update_manifest::download_url("https://release-assets.githubusercontent.com/example"));
    for(const auto *bad: {"http://github.com/file", "https://github.com.evil.invalid/file", "https://release-assets.githubusercontent.com.evil.invalid/file", "file:///tmp/firmware", "https://github.com/other/repo/releases/download/v1/file"})
        assert(!update_manifest::download_url(bad));
    auto *release=cJSON_Parse(R"JSON({"prerelease":false,"draft":false,"tag_name":"v0.7.0","assets":[{"name":"firmware-ota.bin","size":200000,"digest":"sha256:0000000000000000000000000000000000000000000000000000000000000000","browser_download_url":"https://github.com/MareXcodemaster/ecomax-esp32-gateway/releases/download/v0.7.0/firmware-ota.bin"}]})JSON");
    update_manifest::Candidate candidate;
    assert(update_manifest::parse(release,candidate)&&candidate.size==200000&&!strcmp(candidate.version,"0.7.0"));
    cJSON_ReplaceItemInObjectCaseSensitive(release,"prerelease",cJSON_CreateTrue());
    assert(!update_manifest::parse(release,candidate));
    cJSON_ReplaceItemInObjectCaseSensitive(release,"prerelease",cJSON_CreateFalse());
    auto *assets=cJSON_GetObjectItemCaseSensitive(release,"assets"),*asset=cJSON_GetArrayItem(assets,0);
    cJSON_ReplaceItemInObjectCaseSensitive(asset,"size",cJSON_CreateNumber(200000.5));
    assert(!update_manifest::parse(release,candidate));
    cJSON_ReplaceItemInObjectCaseSensitive(asset,"size",cJSON_CreateNumber(0x300000));
    assert(!update_manifest::parse(release,candidate));
    cJSON_ReplaceItemInObjectCaseSensitive(asset,"size",cJSON_CreateNumber(200000));
    cJSON_ReplaceItemInObjectCaseSensitive(asset,"digest",cJSON_CreateString("sha256:bad"));
    assert(!update_manifest::parse(release,candidate));
    cJSON_ReplaceItemInObjectCaseSensitive(asset,"digest",cJSON_CreateString("sha256:0000000000000000000000000000000000000000000000000000000000000000"));
    cJSON_AddItemToArray(assets,cJSON_Duplicate(asset,true));
    assert(!update_manifest::parse(release,candidate));
    cJSON_Delete(release);
    assert(!update_manifest::parse(nullptr,candidate));
    auto *betas=cJSON_Parse(R"JSON([{"prerelease":true,"draft":false,"tag_name":"v0.7.0-beta.10","assets":[{"name":"firmware-ota.bin","size":200000,"digest":"sha256:0000000000000000000000000000000000000000000000000000000000000000","browser_download_url":"https://github.com/MareXcodemaster/ecomax-esp32-gateway/releases/download/v0.7.0-beta.10/firmware-ota.bin"}]}])JSON");
    assert(update_manifest::select(betas,candidate,true)&&candidate.beta&&!strcmp(candidate.version,"0.7.0-beta.10"));
    assert(!update_manifest::select(betas,candidate,false));
    update_manifest::ReleasePages pages;
    auto *older=cJSON_Duplicate(betas,true);
    auto *older_release=cJSON_GetArrayItem(older,0);
    cJSON_ReplaceItemInObjectCaseSensitive(older_release,"tag_name",cJSON_CreateString("v0.7.0-beta.9"));
    cJSON_ReplaceItemInObjectCaseSensitive(cJSON_GetArrayItem(cJSON_GetObjectItemCaseSensitive(older_release,"assets"),0),"browser_download_url",cJSON_CreateString("https://github.com/MareXcodemaster/ecomax-esp32-gateway/releases/download/v0.7.0-beta.9/firmware-ota.bin"));
    for(unsigned i=1;i<pages.page_size;++i)cJSON_AddItemToArray(older,cJSON_Duplicate(older_release,true));
    assert(pages.append(older)&&pages.found&&!pages.complete&&!strcmp(pages.best.version,"0.7.0-beta.9"));
    assert(pages.append(betas)&&pages.complete&&!strcmp(pages.best.version,"0.7.0-beta.10"));
    assert(!pages.can_request()&&!pages.append(betas));
    update_manifest::ReleasePages limited;
    for(unsigned i=0;i<limited.max_pages;++i)assert(limited.append(older));
    assert(!limited.complete&&!limited.can_request()&&!limited.append(betas));
    update_manifest::ReleasePages empty;
    auto *empty_page=cJSON_CreateArray();assert(empty.append(empty_page)&&empty.complete&&!empty.found);cJSON_Delete(empty_page);
    update_manifest::ReleasePages malformed;assert(!malformed.append(nullptr)&&malformed.page==1);
    auto *bad_page=cJSON_CreateArray();cJSON_AddItemToArray(bad_page,cJSON_CreateObject());
    assert(malformed.append(bad_page)&&malformed.complete&&!malformed.found);cJSON_Delete(bad_page);
    cJSON_Delete(older);
    cJSON_ReplaceItemInObjectCaseSensitive(cJSON_GetArrayItem(betas,0),"draft",cJSON_CreateTrue());
    assert(!update_manifest::select(betas,candidate,true));cJSON_Delete(betas);
    assert(network_name::valid("piec") && network_name::valid("kotlownia-2"));
    assert(network_name::valid(std::string(63, 'a').c_str()));
    for (const auto *bad : {"", "-piec", "piec-", "dwa piece", "PIEC", "piec.local", "localhost", "x/y"})
        assert(!network_name::valid(bad));
    assert(!network_name::valid(nullptr) && !network_name::valid(std::string(64, 'a').c_str()));
    access_tests();
    using identity_guard::Action;
    assert(identity_guard::decide("", "EXAMPLE123", true) == Action::enroll);
    assert(identity_guard::decide("EXAMPLE123", "EXAMPLE123", true) == Action::match);
    assert(identity_guard::decide("EXAMPLE123", "OTHER123", true) == Action::reject);
    assert(identity_guard::decide("", "EXAMPLE123", false) == Action::reject);
    assert(identity_guard::decide("", "bad input", true) == Action::reject);
    assert(identity_guard::decide("", "", true) == Action::reject);
    protocol::init();
    diagnostics_tests();
    compatibility_tests();
    for (const auto* frame : {protocol_fixtures::frame_213, protocol_fixtures::frame_8,
                            protocol_fixtures::frame_177, protocol_fixtures::frame_178, protocol_fixtures::frame_212}) {
        const size_t length = frame[1] | (frame[2] << 8);
        auto* result = protocol::describe(frame, length);
        std::fprintf(stderr, "Synthetic frame %u: %s, fields=%d\n", frame[7],
            cJSON_GetObjectItemCaseSensitive(result, "state")->valuestring,
            cJSON_GetObjectItemCaseSensitive(result, "field_count")->valueint);
        cJSON_Delete(result);
    }
    auto* check = protocol::describe(protocol_fixtures::frame_8, sizeof(protocol_fixtures::frame_8));
    auto* items = cJSON_GetObjectItemCaseSensitive(cJSON_GetObjectItemCaseSensitive(check,"data"),"fields");
    for (const auto &expected : protocol_fixtures::values) {
        cJSON *match=nullptr, *item=nullptr;
        cJSON_ArrayForEach(item,items) {
            auto* id=cJSON_GetObjectItemCaseSensitive(item,"id");
            if(cJSON_IsNumber(id)&&id->valueint==expected.id)match=item;
        }
        auto* value=cJSON_GetObjectItemCaseSensitive(match,"value");
        double actual=cJSON_IsBool(value)?cJSON_IsTrue(value):cJSON_IsNumber(value)?value->valuedouble:NAN;
        if(!std::isfinite(actual)||std::fabs(actual-expected.value)>.0001)
            std::fprintf(stderr,"Mismatch synthetic field %u: expected %g, got %g\n",expected.id,expected.value,actual);
    }
    cJSON_Delete(check);
    std::fprintf(stderr,"Thermostat self-test: %d\n",plum::thermostat_self_test());
    if (!protocol::self_test()) { std::fprintf(stderr, "FAIL protocol self-test\n"); return 1; }
    for (const auto &fixture : sensor_fixtures) {
        plum::Sensors s;
        assert(plum::decode_sensors(fixture.data, fixture.size, s));
        assert(std::fabs(s.temperature[0] - fixture.heating) < .00001f);
        assert(std::fabs(s.temperature[2] - fixture.water) < .00001f);
        assert(s.heating_target == 75 && s.water_heater_target == 44);
        assert(!std::strcmp(s.module_version[0], "8.41.38.L0"));
        assert(!std::strcmp(s.module_version[5], "8.30.28"));
        assert(s.thermostat_slots == 3 && s.mixer_slots == 4);
        assert(s.thermostats[0].available && s.mixers[0].available);
        plum::Reader locate(fixture.data,fixture.size);unsigned versions=locate.u8();locate.skip(versions*3+9);
        unsigned temperatures=locate.u8();locate.skip(temperatures*5+4);unsigned alerts=locate.u8();locate.skip(alerts);
        auto fuel_offset=locate.pos;std::vector<uint8_t> changed(fixture.data,fixture.data+fixture.size);
        for(unsigned raw:{0,50,100,101,201,254,255}) {
            changed[fuel_offset]=raw;assert(plum::decode_sensors(changed.data(),changed.size(),s));
            assert(s.fuel_level_raw==static_cast<int>(raw));
            assert(s.fuel_level==(raw<=100?static_cast<int>(raw):-1));
            assert(s.fuel_calibrating==(raw<=100?0:raw==255?-1:1));
        }
        changed[fuel_offset]=201;changed[fuel_offset+16]=9;
        assert(plum::decode_sensors(changed.data(),changed.size(),s));
        assert(s.fuel_level_raw==201&&s.fuel_level==100&&s.fuel_calibrating==-1);
        for (size_t length = 0; length < fixture.size; ++length)
            assert(!plum::decode_sensors(fixture.data, length, s));
    }
    assert(plum::decode_fuel_level(-1,true).percent==-1&&plum::decode_fuel_level(256,true).percent==-1);
    puts("PASS fuel calibration: raw code retained, CAL is not zero percent, other module versions keep offset compatibility");
    puts("PASS: real protocol self-test, truncated synthetic sensor frames, identity guards, NVS password persistence/failure/erase");
}
