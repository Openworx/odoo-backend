import { patch } from "@web/core/utils/patch";
import { WebClient } from "@web/webclient/webclient";

/**
 * Without an action in the URL Community opens the first app. We show the
 * app launcher instead, so /odoo behaves like a home screen.
 */
patch(WebClient.prototype, {
    _loadDefaultApp() {
        this.env.services.app_launcher.open();
    },
});
