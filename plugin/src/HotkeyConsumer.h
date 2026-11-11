#pragma once

#include <atomic>

#include "vendor/OSFSettings.h"
#include "OSFUI.h"

namespace HyperterminalCompanion
{
    // Ordner  views/hyperterminal/panel  ->  "<Mod>/<Ansicht>"
    inline constexpr const char* kModId = "hyperterminal";
    inline constexpr const char* kViewId = "hyperterminal/panel";
    inline constexpr const char* kHotkeyId = "openTerminal";

    // One instance for the whole process lifetime (the callbacks keep a pointer to it).
    class Consumer final
    {
    public:
        bool Initialize();

    private:
        static void OnHotkey(const char*, const char*, void* user) noexcept;
        static void OnMusicList(const OSFUI::API::Request& request, void* user) noexcept;
        static void OnMusicOpen(const OSFUI::API::Request& request, void* user) noexcept;
        static void OnStarcadeOpen(const OSFUI::API::Request& request, void* user) noexcept;
        static void OnLifecycle(const char* viewId, OSFUI::API::ViewLifecyclePhase phase, void* user) noexcept;
        OSFSettings::API::Client m_settings;
        OSFUI::API::Client m_views;
        std::atomic_bool m_shown{ false };         // set by the lifecycle callback
        std::atomic_bool m_retryPending{ false };  // one safety retry at a time
        bool m_attempted{};
        bool m_initialized{};
    };
}
