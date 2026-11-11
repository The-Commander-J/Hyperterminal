#include "HotkeyConsumer.h"

#include <REX/REX.h>

#include <atomic>
#include <chrono>
#include <cstdio>
#include <iterator>
#include <cstdlib>
#include <filesystem>
#include <mutex>
#include <set>
#include <string>
#include <utility>
#include <thread>
#include <vector>
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <Windows.h>
#include <initguid.h>
#include <shellapi.h>
#include <ShlObj.h>
#include <KnownFolders.h>
#undef ERROR

namespace HyperterminalCompanion
{
    namespace
    {
        std::filesystem::path RealMusicDir();
        std::string Narrow(const std::filesystem::path& p);
    }

    bool Consumer::Initialize()
    {
        if (m_attempted) return m_initialized;
        m_attempted = true;
        if (!m_settings.Init() || !m_settings.IsReady() || !m_views.Init()) return false;
        // Makes sure the view folder is known; it is only created on first open.
        if (!m_views.RegisterView(kViewId)) {
            REX::WARN("Hyperterminal view '{}' could not be registered", kViewId);
            return false;
        }
        // Tells us whether the terminal is currently shown (used by the safety retry below).
        if (!m_views.RegisterViewLifecycle(kViewId, &OnLifecycle, this)) {
            REX::WARN("Hyperterminal lifecycle callback could not be registered");
        }
        // Lets the page ask which audio files lie in the view's music/ folder.
        if (!m_views.RegisterRequest("hyperterminal.music.list", &OnMusicList, this)) {
            REX::WARN("Hyperterminal music list endpoint could not be registered");
        }
        if (!m_views.RegisterRequest("hyperterminal.music.open", &OnMusicOpen, this)) {
            REX::WARN("Hyperterminal open-folder endpoint could not be registered");
        }
        if (!m_views.RegisterRequest("hyperterminal.starcade.open", &OnStarcadeOpen, this)) {
            REX::WARN("Could not register the Starcade request");
        }
        const auto status = m_settings.RegisterHotkey(kModId, kHotkeyId, &OnHotkey, this);
        if (status != OSFSettings::API::Status::Ok) {
            REX::ERROR("Hyperterminal hotkey registration failed: {}", static_cast<unsigned>(status));
            return false;
        }
        {
            std::error_code ec;
            const auto music = RealMusicDir();
            std::filesystem::create_directories(music, ec);
            REX::INFO("Hyperterminal music folder: {}", Narrow(music));
        }
        m_initialized = true;
        REX::INFO("Hyperterminal Companion ready");
        return true;
    }

    namespace
    {
        // Never throws on non-ASCII names (path::string() does in some code pages).
        std::string Narrow(const std::filesystem::path& p)
        {
            const auto u8 = p.generic_u8string();
            return std::string(u8.begin(), u8.end());
        }

        std::string JsonEscape(const std::string& in)
        {
            std::string out;
            for (unsigned char ch : in) {
                switch (ch) {
                case '"': out += "\\\""; break;
                case '\\': out += "\\\\"; break;
                default:
                    if (ch < 0x20) { char buf[8]; snprintf(buf, sizeof buf, "\\u%04x", ch); out += buf; }
                    else out += static_cast<char>(ch);
                }
            }
            return out;
        }

        std::filesystem::path MusicDir()
        {
            wchar_t buf[MAX_PATH * 2]{};
            const auto n = GetModuleFileNameW(nullptr, buf, static_cast<DWORD>(std::size(buf)));
            std::filesystem::path root = n ? std::filesystem::path(buf).parent_path() : std::filesystem::current_path();
            return root / "Data" / "SFSE" / "Plugins" / "OSFUI" / "views" / "hyperterminal" / "panel" / "music";
        }
    }

    namespace
    {
        std::mutex g_copyMutex;

        // OSF UI copies the view folder into a real-path cache when the game starts (MO2/USVFS), and the
        // browser only sees that copy. Files added later are therefore copied there as well.
        // The folder players put their music into: a normal folder next to the game's other user data, so it is
        // not part of the mod and not subject to Mod Organizer's virtual file system.
        std::filesystem::path RealMusicDir()
        {
            PWSTR value = nullptr;
            std::filesystem::path root;
            if (SUCCEEDED(SHGetKnownFolderPath(FOLDERID_Documents, KF_FLAG_CREATE, nullptr, &value)) && value) {
                root = value;
                CoTaskMemFree(value);
            } else if (const wchar_t* profile = _wgetenv(L"USERPROFILE")) {
                root = std::filesystem::path(profile) / "Documents";
            }
            return root / "My Games" / "Starfield" / "Hyperterminal" / "music";
        }

        std::vector<std::filesystem::path> CacheMusicDirs()
        {
            std::vector<std::filesystem::path> dirs;
            const wchar_t* local = _wgetenv(L"LOCALAPPDATA");
            if (!local) return dirs;
            const std::filesystem::path root = std::filesystem::path(local) / "OSFUI";
            for (const char* cache : { "legacy-views-cache", "views-cache" }) {
                std::error_code ec;
                const auto panel = root / cache / "mods" / "hyperterminal" / "panel";
                if (std::filesystem::is_directory(panel, ec)) dirs.push_back(panel / "music");
            }
            return dirs;
        }

        // Where the browser reads the files from: the OSF UI cache (MO2), or the view folder itself.
        std::vector<std::filesystem::path> Targets()
        {
            auto dirs = CacheMusicDirs();
            if (dirs.empty()) dirs.push_back(MusicDir());
            return dirs;
        }

        void SyncToCache(const std::vector<std::pair<std::filesystem::path, std::filesystem::path>>& sources)
        {
            std::lock_guard lock(g_copyMutex);
            for (const auto& dir : Targets()) {
                for (const auto& [src, rel] : sources) {
                    std::error_code ec;
                    const auto dst = dir / rel;
                    if (std::filesystem::exists(dst, ec) && std::filesystem::equivalent(src, dst, ec)) continue;  // same file
                    const auto size = std::filesystem::file_size(src, ec);
                    if (ec) { REX::WARN("Hyperterminal cannot read '{}': {}", Narrow(rel), ec.message()); continue; }
                    if (std::filesystem::is_regular_file(dst, ec) && !ec && std::filesystem::file_size(dst, ec) == size) {
                        // Same size: only copy again when the source is newer (for example edited tags).
                        const auto s = std::filesystem::last_write_time(src, ec);
                        const auto d = std::filesystem::last_write_time(dst, ec);
                        if (ec || s <= d) continue;
                    }
                    std::filesystem::create_directories(dst.parent_path(), ec);
                    if (ec) REX::WARN("Hyperterminal cannot create '{}': {}", Narrow(dst.parent_path()), ec.message());
                    auto part = dst;
                    part += L".part";
                    std::filesystem::copy_file(src, part, std::filesystem::copy_options::overwrite_existing, ec);
                    // The copy inherits the source attributes (e.g. read-only); OSF UI must be able to delete it later.
                    if (!ec) SetFileAttributesW(part.c_str(), FILE_ATTRIBUTE_NORMAL);
                    if (!ec) std::filesystem::rename(part, dst, ec);
                    if (ec) REX::WARN("Hyperterminal could not copy '{}' into the view cache: {}", Narrow(rel), ec.message());
                    else REX::INFO("Hyperterminal copied '{}' into the view cache", Narrow(rel));
                }
            }
        }
    }

    namespace
    {
        std::atomic_bool g_worker{ false };

        // 0 = in the cache and current, 1 = in the cache but outdated, 2 = not in the cache yet.
        int CacheState(const std::filesystem::path& src, const std::filesystem::path& rel)
        {
            int worst = 0;
            for (const auto& dir : Targets()) {
                std::error_code ec;
                const auto dst = dir / rel;
                if (std::filesystem::exists(dst, ec) && std::filesystem::equivalent(src, dst, ec)) continue;  // same file
                if (!std::filesystem::is_regular_file(dst, ec) || ec) return 2;
                if (std::filesystem::file_size(dst, ec) != std::filesystem::file_size(src, ec)) { worst = 1; continue; }
                const auto s = std::filesystem::last_write_time(src, ec);
                const auto d = std::filesystem::last_write_time(dst, ec);
                if (!ec && s > d) worst = 1;
            }
            return worst;
        }
    }

    void Consumer::OnMusicList(const OSFUI::API::Request& request, void*) noexcept
    {
        try {
            const auto dir = MusicDir();
            std::vector<std::pair<std::filesystem::path, std::filesystem::path>> files;  // full path, path below music/
            std::set<std::string> known;
            for (const auto& root : { RealMusicDir(), dir }) {
                std::error_code ec;
                for (std::filesystem::recursive_directory_iterator it(root, ec), end; !ec && it != end; it.increment(ec)) {
                    std::error_code e2;
                    if (!it->is_regular_file(e2)) continue;
                    auto rel = it->path().lexically_relative(root);
                    if (known.insert(Narrow(rel)).second) files.emplace_back(it->path(), rel);
                }
            }
            // Files that are not in the browser cache yet are copied in the background and listed once they are
            // there. The answer comes immediately, so large folders never run into a timeout.
            std::vector<std::pair<std::filesystem::path, std::filesystem::path>> todo;
            std::string json = "{\"files\":[";
            bool first = true;
            for (const auto& item : files) {
                const int state = CacheState(item.first, item.second);
                if (state > 0) todo.push_back(item);
                if (state >= 2) continue;
                const auto u8 = item.second.generic_u8string();
                if (!first) json += ",";
                first = false;
                json += "\"" + JsonEscape(std::string(u8.begin(), u8.end())) + "\"";
            }
            json += "],\"pending\":" + std::to_string(todo.size()) + ",\"folder\":\"" + JsonEscape(Narrow(RealMusicDir())) + "\"}";
            {
                static std::string lastSeen;
                std::string seen;
                for (const auto& item : files) seen += Narrow(item.second) + "\n";
                if (seen != lastSeen) {
                    lastSeen = seen;
                    for (const auto& item : files) REX::INFO("Hyperterminal sees: {}", Narrow(item.second));
                }
            }
            REX::INFO("Hyperterminal cache folders in use: {}", Targets().size());
            REX::INFO("Hyperterminal music list: {} ({} files, {} to copy)", Narrow(dir), files.size(), todo.size());
            if (!todo.empty() && !g_worker.exchange(true)) {
                std::thread([todo = std::move(todo)]() noexcept {
                    try { SyncToCache(todo); } catch (const std::exception& e) { REX::WARN("Hyperterminal copy aborted: {}", e.what()); } catch (...) { REX::WARN("Hyperterminal copy aborted"); }
                    g_worker.store(false);
                }).detach();
            }
            request.Reply(json.c_str());
        } catch (...) {
            request.Reject("list-failed", "Could not read the music folder");
        }
    }

    void Consumer::OnMusicOpen(const OSFUI::API::Request& request, void*) noexcept
    {
        try {
            const auto dir = RealMusicDir();
            std::error_code ec;
            std::filesystem::create_directories(dir, ec);
            // Starts Explorer as its own process; nothing of it belongs to the game or the overlay.
            const auto result = reinterpret_cast<INT_PTR>(ShellExecuteW(nullptr, L"open", dir.c_str(), nullptr, nullptr, SW_SHOWNORMAL));
            REX::INFO("Hyperterminal open music folder: {} (result {})", Narrow(dir), static_cast<long long>(result));
            const std::string json = "{\"path\":\"" + JsonEscape(Narrow(dir)) + "\",\"ok\":" + (result > 32 ? "true" : "false") + "}";
            request.Reply(json.c_str());
        } catch (...) {
            request.Reject("open-failed", "Could not open the music folder");
        }
    }

    // Opens the Starcade OS overlay (another mod's OSF UI view). The exact view id is not documented,
    // so the likely ids are tried in turn; RequestMenu only returns true for a view that exists.
    void Consumer::OnStarcadeOpen(const OSFUI::API::Request& request, void* user) noexcept
    {
        auto& self = *static_cast<Consumer*>(user);
        static constexpr const char* kCandidates[] = {
            "starcade.arcade/launcher", "starcade.arcade/arcade", "starcade.arcade/starcade", "starcade.arcade/main", "starcade.arcade/index"
        };
        try {
            for (const char* id : kCandidates) {
                const bool queued = self.m_views.RequestMenu(id, true);
                REX::INFO("Hyperterminal Starcade open '{}' -> {}", id, queued ? "queued" : "unknown view");
                if (queued) {
                    const std::string json = std::string("{\"ok\":true,\"view\":\"") + id + "\"}";
                    request.Reply(json.c_str());
                    return;
                }
            }
            request.Reply("{\"ok\":false}");
        } catch (...) {
            request.Reject("open-failed", "Could not open Starcade OS");
        }
    }

    void Consumer::OnLifecycle(const char*, OSFUI::API::ViewLifecyclePhase phase, void* user) noexcept
    {
        auto& self = *static_cast<Consumer*>(user);
        if (phase == OSFUI::API::ViewLifecyclePhase::kShown) {
            self.m_shown.store(true);
            self.m_views.EmitEvent(kViewId, "hyperterminal.shown", "{}");  // the page plays its opening effect
        } else if (phase == OSFUI::API::ViewLifecyclePhase::kHidden) {
            self.m_shown.store(false);
            self.m_views.EmitEvent(kViewId, "hyperterminal.hidden", "{}");
        }
    }

    void Consumer::OnHotkey(const char*, const char*, void* user) noexcept
    {
        auto& self = *static_cast<Consumer*>(user);
        REX::INFO("Hyperterminal hotkey pressed (terminal shown: {})", self.m_shown.load());
        // Only queues the request; the callback never touches the engine directly.
        if (!self.m_views.RequestMenu(kViewId, true)) {
            REX::WARN("Hyperterminal open request could not be queued");
        }
        // Safety net: if the terminal is still not shown shortly afterwards (for example because the
        // previous close had not finished), ask once more. A repeated open of a shown view is harmless.
        try {
            if (self.m_retryPending.exchange(true)) return;
            std::thread([&self]() noexcept {
                std::this_thread::sleep_for(std::chrono::milliseconds(400));
                if (!self.m_shown.load()) {
                    REX::INFO("Hyperterminal not shown after 400 ms - retrying the open request");
                    self.m_views.RequestMenu(kViewId, true);
                }
                self.m_retryPending.store(false);
            }).detach();
        } catch (...) {
            self.m_retryPending.store(false);
        }
    }
}
