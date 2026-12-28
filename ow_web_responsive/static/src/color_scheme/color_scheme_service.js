import { reactive } from "@odoo/owl";
import { browser } from "@web/core/browser/browser";
import { cookie } from "@web/core/browser/cookie";
import { _t } from "@web/core/l10n/translation";
import { rpc } from "@web/core/network/rpc";
import { registry } from "@web/core/registry";
import { session } from "@web/session";

const SYSTEM_SCHEME_COOKIE = "ow_system_scheme";
const RELOAD_GUARD_KEY = "ow_web_responsive.scheme_reload";

export const LABELS = {
    system: _t("Follow system"),
    light: _t("Light"),
    dark: _t("Dark"),
};

/**
 * The server picks the light or dark asset bundle (ir.http.color_scheme).
 * When the user follows the OS setting we report it via a cookie and reload
 * once, at startup, if the page was served with the other bundle.
 */
export const colorSchemeService = {
    start() {
        const info = session.ow_web_responsive;
        if (!info) {
            return null;
        }
        const state = reactive({
            preference: info.color_scheme_preference,
            active: info.active_color_scheme,
        });
        const media = browser.matchMedia?.("(prefers-color-scheme: dark)");

        const reloadOnce = (target) => {
            if (browser.sessionStorage.getItem(RELOAD_GUARD_KEY) === target) {
                return; // already tried: avoid a reload loop if cookies are blocked
            }
            browser.sessionStorage.setItem(RELOAD_GUARD_KEY, target);
            browser.location.reload();
        };

        const reportSystemScheme = () => {
            const system = media.matches ? "dark" : "light";
            cookie.set(SYSTEM_SCHEME_COOKIE, system);
            return system;
        };

        if (media) {
            const system = reportSystemScheme();
            if (state.preference === "system" && state.active !== system) {
                reloadOnce(system);
            } else {
                browser.sessionStorage.removeItem(RELOAD_GUARD_KEY);
            }
            // The OS can switch at any moment (e.g. at sunset). Only report it:
            // reloading now would throw away what the user is typing. The next
            // page load picks up the new scheme.
            media.addEventListener?.("change", reportSystemScheme);
        }

        return {
            /** Reactive { preference, active }, for components that render the choice. */
            state,
            get preference() {
                return state.preference;
            },
            /** The scheme the page is rendered with right now: "light" or "dark". */
            get active() {
                return state.active;
            },
            /** Flip between light and dark (an explicit choice, not "system"). */
            toggle() {
                return this.set(state.active === "dark" ? "light" : "dark");
            },
            async set(preference) {
                const result = await rpc("/ow_web_responsive/color_scheme", { scheme: preference });
                state.preference = result.color_scheme_preference;
                if (result.active_color_scheme !== state.active) {
                    browser.sessionStorage.removeItem(RELOAD_GUARD_KEY);
                    browser.location.reload();
                }
            },
        };
    },
};

registry.category("services").add("ow_web_responsive_color_scheme", colorSchemeService);
