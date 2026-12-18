import { reactive } from "@odoo/owl";
import { registry } from "@web/core/registry";
import { AppLauncher } from "./app_launcher";

/**
 * Holds the open/closed state of the full-screen app launcher and mounts the
 * launcher component once in the web client's main components container.
 */
export const appLauncherService = {
    dependencies: ["action"],
    start(env, { action }) {
        const state = reactive({ isOpen: false, canClose: false });

        registry.category("main_components").add("ow_web_responsive.AppLauncher", {
            Component: AppLauncher,
            props: {},
        });

        const hasOpenAction = () => Boolean(action.currentController);
        // Kept in the reactive state, so the close button appears when an
        // action loads behind the open launcher (e.g. browser back).
        const updateCanClose = () => {
            state.canClose = hasOpenAction();
        };
        env.bus.addEventListener("ACTION_MANAGER:UI-UPDATED", updateCanClose);

        return {
            state,
            get isOpen() {
                return state.isOpen;
            },
            /** The launcher can only be dismissed when something is behind it. */
            get canClose() {
                return state.canClose;
            },
            open() {
                updateCanClose();
                state.isOpen = true;
            },
            close() {
                if (hasOpenAction()) {
                    state.isOpen = false;
                }
            },
            forceClose() {
                state.isOpen = false;
            },
            toggle() {
                state.isOpen ? this.close() : this.open();
            },
        };
    },
};

registry.category("services").add("app_launcher", appLauncherService);
