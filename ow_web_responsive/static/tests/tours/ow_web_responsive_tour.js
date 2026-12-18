import { registry } from "@web/core/registry";

function launcherIsActiveElement() {
    const { ui } = odoo.__WOWL_DEBUG__.root.env.services;
    if (ui.activeElement !== document.querySelector(".o_ow_launcher")) {
        throw new Error("The open launcher is not the UI's active element");
    }
}

// Uses the "Apps" app from base, so the tour runs on a database with only
// this module (and its dependency web) installed.
registry.category("web_tour.tours").add("ow_web_responsive_launcher", {
    steps: () => [
        // The launcher opens by itself on /odoo.
        { trigger: ".o_ow_launcher .o_ow_search input:focus", run: launcherIsActiveElement },
        // Nothing behind it yet, so no close button; it appears once an action
        // loads behind the open launcher.
        {
            trigger: ".o_ow_launcher:not(:has(.o_ow_launcher_close))",
            run() {
                odoo.__WOWL_DEBUG__.root.env.services.action.doAction("base.open_module_tree");
            },
        },
        { trigger: ".o_ow_launcher .o_ow_launcher_close" },
        // Arrow keys: the first press shows the highlight, the next one moves it.
        { trigger: ".o_ow_launcher .o_ow_search input", run: "press ArrowRight" },
        { trigger: ".o_ow_grid .o_ow_item:nth-child(1).o_ow_active" },
        { trigger: ".o_ow_launcher .o_ow_search input", run: "press ArrowRight" },
        { trigger: ".o_ow_grid .o_ow_item:nth-child(2).o_ow_active" },
        // Search; links use the same URL as Odoo's own menus.
        { trigger: ".o_ow_launcher .o_ow_search input", run: "edit Apps" },
        { trigger: ".o_ow_results .o_ow_item:nth-child(1).o_ow_active[href='/odoo/apps']" },
        // Screen readers: combobox points at the highlighted option, and the
        // number of results is announced.
        {
            trigger: ".o_ow_results .o_ow_item:nth-child(1)[role=option][aria-selected=true]",
            run() {
                const input = document.querySelector(".o_ow_search input[role=combobox]");
                const active = document.querySelector(".o_ow_item.o_ow_active");
                if (input.getAttribute("aria-activedescendant") !== active.id) {
                    throw new Error("aria-activedescendant does not point at the highlighted item");
                }
            },
        },
        { trigger: ".o_ow_launcher [role=status]:contains(Results:)" },
        // Left/right belong to the search field while searching.
        { trigger: ".o_ow_launcher .o_ow_search input", run: "press ArrowDown" },
        { trigger: ".o_ow_results .o_ow_item:nth-child(2).o_ow_active" },
        { trigger: ".o_ow_launcher .o_ow_search input", run: "press ArrowLeft" },
        { trigger: ".o_ow_results .o_ow_item:nth-child(2).o_ow_active" },
        { trigger: ".o_ow_launcher .o_ow_search input", run: "press Enter" },
        { trigger: "body:not(:has(.o_ow_launcher)) .o_breadcrumb:contains(Apps)" },
        // Reopen from the navbar and close with Escape.
        { trigger: ".o_main_navbar .o_ow_launcher_toggle", run: "click" },
        { trigger: ".o_ow_launcher .o_ow_item", run: launcherIsActiveElement },
        // A component mounted while the launcher is open (e.g. a chat window)
        // binds its Escape hotkey to it; Escape must still close the launcher.
        {
            trigger: ".o_ow_launcher .o_ow_item",
            run() {
                const { hotkey } = odoo.__WOWL_DEBUG__.root.env.services;
                window.__owEscapeTaken = false;
                window.__owRemoveEscape = hotkey.add("escape", () => {
                    window.__owEscapeTaken = true;
                });
            },
        },
        { trigger: ".o_ow_launcher .o_ow_search input", run: "press Escape" },
        {
            trigger: "body:not(:has(.o_ow_launcher)) .o_breadcrumb:contains(Apps)",
            run() {
                window.__owRemoveEscape();
                if (window.__owEscapeTaken) {
                    throw new Error("Escape went to another hotkey instead of the launcher");
                }
            },
        },
        // Appearance offers all three choices, with the current one checked.
        { trigger: ".o_user_menu button", run: "click" },
        { trigger: ".o_ow_scheme_menu button[role=radio][aria-checked=true]" },
        { trigger: ".o_ow_scheme_menu:has(button[role=radio]:nth-of-type(3))" },
        // Light/dark button in the navbar.
        { trigger: ".o_main_navbar .o_ow_scheme_toggle button[aria-pressed]" },
    ],
});
