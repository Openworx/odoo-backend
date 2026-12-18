import { Component } from "@odoo/owl";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";

/** Navbar button that switches between the light and dark backend. */
export class ColorSchemeToggle extends Component {
    static template = "ow_web_responsive.ColorSchemeToggle";
    static props = {};

    setup() {
        this.colorScheme = useService("ow_web_responsive_color_scheme");
    }

    get isDark() {
        return this.colorScheme.active === "dark";
    }

    get title() {
        return this.isDark ? _t("Switch to light mode") : _t("Switch to dark mode");
    }

    onClick() {
        this.colorScheme.toggle();
    }
}

registry.category("systray").add(
    "ow_web_responsive.color_scheme_toggle",
    {
        Component: ColorSchemeToggle,
        isDisplayed: (env) => Boolean(env.services.ow_web_responsive_color_scheme),
    },
    { sequence: 5 }
);
