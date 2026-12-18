import { patch } from "@web/core/utils/patch";
import { NavBar } from "@web/webclient/navbar/navbar";

patch(NavBar.prototype, {
    onLauncherToggle() {
        this.env.services.app_launcher.toggle();
    },
    /** Mobile sidebar: "All Apps" opens the full-screen launcher instead. */
    onAllAppsBtnClick() {
        this._closeAppMenuSidebar();
        this.env.services.app_launcher.open();
    },
});
