-- Gehört in den Ordner  <osf-ui-Repository>/examples/HyperterminalCompanion  (neben "settings-view")
local repo = path.absolute("../..", os.scriptdir())
local plugin = os.scriptdir()
includes(path.join(repo, "lib/commonlibsf"))

set_project("Hyperterminal Companion")
set_version("1.0.0")
set_languages("c++23")
set_arch("x64")
add_rules("mode.debug", "mode.releasedbg")

target("Hyperterminal Companion")
    set_basename("HyperterminalCompanion")
    add_rules("commonlibsf.plugin", {
        name = "Hyperterminal Companion",
        author = "Hyperterminal",
        description = "Opens the Hyperterminal view with a rebindable hotkey (default F6)"
    })
    add_files("src/*.cpp")
    add_syslinks("shell32", "ole32")
    add_includedirs("src", path.join(repo, "sdk"))
    after_install(function(target)
        -- Schema (Tastenbelegung) und DLL in einen fertigen MO2-Mod-Ordner kopieren
        os.cp(path.join(plugin, "data", "*"), target:installdir())
        local plugins = path.join(target:installdir(), "SFSE", "Plugins")
        os.mkdir(plugins)
        local dll = path.join(target:targetdir(), "HyperterminalCompanion.dll")
        local pdb = path.join(target:targetdir(), "HyperterminalCompanion.pdb")
        if not os.isfile(dll) then raise("Plugin DLL was not built: " .. dll) end
        os.cp(dll, plugins)
        if os.isfile(pdb) then os.cp(pdb, plugins) end
    end)
