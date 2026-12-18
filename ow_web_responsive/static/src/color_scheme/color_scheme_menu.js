import { Component, useState } from "@odoo/owl";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";
import { LABELS } from "./color_scheme_service";

const OPTIONS = [
    { value: "system", icon: "fa-adjust" },
    { value: "light", icon: "fa-sun-o" },
    { value: "dark", icon: "fa-moon-o" },
];

/** "Appearance" row in the user menu with all three choices visible. */
export class ColorSchemeMenuItem extends Component {
    static template = "ow_web_responsive.ColorSchemeMenuItem";
    static props = {};

    setup() {
        this.service = this.env.services.ow_web_responsive_color_scheme;
        this.scheme = useState(this.service.state);
        this.title = _t("Appearance");
        this.options = OPTIONS.map((o) => ({ ...o, label: LABELS[o.value] }));
    }

    select(value) {
        if (value !== this.scheme.preference) {
            this.service.set(value);
        }
    }
}

function colorSchemeItem(env) {
    return {
        type: "component",
        id: "ow_web_responsive_color_scheme",
        contentComponent: ColorSchemeMenuItem,
        hide: !env.services.ow_web_responsive_color_scheme,
        sequence: 55,
    };
}

registry.category("user_menuitems").add("ow_web_responsive_color_scheme", colorSchemeItem);
