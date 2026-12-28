import { browser } from "@web/core/browser/browser";
import { router } from "@web/core/browser/router";
import { patch } from "@web/core/utils/patch";
import { WebClient } from "@web/webclient/webclient";

/**
 * Without an action in the URL Community opens the first app. We show the
 * app launcher instead, so /odoo behaves like a home screen.
 */
patch(WebClient.prototype, {
    _loadDefaultApp() {
        // No action is loaded, so the router never stores a state for this
        // history entry, and it ignores entries without one when the user
        // comes back to them with the browser's back button.
        if (!browser.history.state) {
            browser.history.replaceState(
                { nextState: router.current },
                "",
                browser.location.href
            );
        }
        this.env.services.app_launcher.open();
    },
});
