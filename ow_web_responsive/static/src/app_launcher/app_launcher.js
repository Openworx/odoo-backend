import { Component, onPatched, useEffect, useExternalListener, useRef, useState } from "@odoo/owl";
import { hasTouch, isMobileOS } from "@web/core/browser/feature_detection";
import { useHotkey } from "@web/core/hotkeys/hotkey_hook";
import { localization } from "@web/core/l10n/localization";
import { _t } from "@web/core/l10n/translation";
import { normalize } from "@web/core/l10n/utils";
import { useActiveElement } from "@web/core/ui/ui_service";
import { user } from "@web/core/user";
import { useBus, useService } from "@web/core/utils/hooks";
import { fuzzyLookup } from "@web/core/utils/search";

const MAX_RESULTS = 30;
const SWIPE_CLOSE_DISTANCE = 90; // px

const isOnButton = (target) => Boolean(target?.closest?.("button"));

/**
 * Build a flat list of every menu entry that opens an action, with the
 * breadcrumb-like path ("Sales / Orders / Quotations") used for searching.
 */
function collectMenuEntries(menuService) {
    const entries = [];
    const walk = (node, app, path) => {
        const label = [...path, node.name];
        if (node.actionID && node !== app) {
            entries.push({ id: node.id, menu: node, app, label: label.join(" / ") });
        }
        for (const child of node.childrenTree || []) {
            walk(child, app, label);
        }
    };
    for (const app of menuService.getApps()) {
        walk(menuService.getMenuAsTree(app.id), app, []);
    }
    return entries;
}

export class AppLauncher extends Component {
    static template = "ow_web_responsive.AppLauncher";
    static props = {};

    setup() {
        this.menuService = useService("menu");
        this.launcher = useService("app_launcher");
        this.ui = useService("ui");
        this.launcherState = useState(this.launcher.state);
        this.state = useState({ query: "", activeIndex: 0, keyboardNav: false, menusVersion: 0 });
        this.inputRef = useRef("search");
        this.gridRef = useRef("grid");
        this.rootRef = useRef("root");
        this.userName = user.name;
        this.cache = null;

        // Make the launcher the UI's active element while it is open: Tab
        // stays inside it and hotkeys of the page behind it are inactive.
        // Must run before the effect below, which then moves the focus. Like
        // Odoo's useAutofocus, not to the search on touch devices: that opens
        // the virtual keyboard on top of the apps.
        useActiveElement("root");
        useEffect(
            (isOpen) => {
                if (isOpen) {
                    const target = hasTouch() || isMobileOS() ? this.rootRef : this.inputRef;
                    target.el?.focus();
                } else {
                    // Reset on close, so keys typed right after opening survive.
                    this.state.query = "";
                    this.state.activeIndex = 0;
                    this.state.keyboardNav = false;
                    this.cache = null;
                }
            },
            () => [this.launcherState.isOpen]
        );
        onPatched(() => {
            this.gridRef.el
                ?.querySelector(".o_ow_active")
                ?.scrollIntoView({ block: "nearest" });
        });

        // Runs before Odoo's hotkeys (capture phase): Escape closes the launcher,
        // and printable keys go to our search field instead of the page's.
        useExternalListener(window, "keydown", this.onWindowKeydown.bind(this), { capture: true });

        // Hotkeys are bound to the active element at mount time, when the
        // launcher is closed. Register them as global and only enable them
        // while the launcher is the active element (not under a dialog).
        const whenOpen = {
            isAvailable: () => this.isActive,
            bypassEditableProtection: true,
            allowRepeat: true,
            global: true,
        };
        // Left/right only move through the grid; in the result list they
        // move the caret in the search field.
        const inGrid = { ...whenOpen, isAvailable: () => this.isActive && !this.isSearching };
        // In right-to-left languages the grid runs from right to left.
        const toTheRight = () => (localization.direction === "rtl" ? -1 : 1);
        useHotkey("arrowright", () => this.move(toTheRight()), inGrid);
        useHotkey("arrowleft", () => this.move(-toTheRight()), inGrid);
        useHotkey("arrowdown", () => this.move(this.columns), whenOpen);
        useHotkey("arrowup", () => this.move(-this.columns), whenOpen);
        // On a focused button (Close), Enter belongs to that button.
        useHotkey("enter", () => this.openActive(), {
            ...whenOpen,
            allowRepeat: false,
            isAvailable: (target) => this.isActive && !isOnButton(target),
        });

        // Odoo starts with the menus stored in the browser and replaces them
        // when the server's answer differs.
        useBus(this.env.bus, "MENUS:APP-CHANGED", () => this.onMenusChanged());
    }

    get isActive() {
        const el = this.rootRef.el;
        return Boolean(el) && this.ui.activeElement === el;
    }

    get greeting() {
        const hour = new Date().getHours();
        if (hour < 12) {
            return _t("Good morning, %s", this.userName);
        }
        if (hour < 18) {
            return _t("Good afternoon, %s", this.userName);
        }
        return _t("Good evening, %s", this.userName);
    }

    get apps() {
        return this.menuService.getApps();
    }

    get isSearching() {
        return this.state.query.trim().length > 0;
    }

    /**
     * Items currently on screen: all apps, or the search results. Cached per
     * query (the getter is read several times per render) and dropped on close
     * and when the menus change.
     */
    get items() {
        const query = this.state.query.trim();
        const menusVersion = this.state.menusVersion;
        if (this.cache?.menusVersion !== menusVersion) {
            this.cache = { menusVersion, query: null, items: [], menuEntries: null };
        }
        if (this.cache.query !== query) {
            this.cache.query = query;
            this.cache.items = this.computeItems(query);
        }
        return this.cache.items;
    }

    onMenusChanged() {
        this.state.menusVersion++;
        const last = Math.max(0, this.items.length - 1);
        this.state.activeIndex = Math.min(this.state.activeIndex, last);
    }

    computeItems(query) {
        const appItem = (app) => ({ id: app.id, menu: app, app, label: app.name });
        if (!query) {
            return this.apps.map(appItem);
        }
        const normalizedQuery = normalize(query);
        const appHits = this.apps
            .filter((app) => normalize(app.name).includes(normalizedQuery))
            .map(appItem);
        this.cache.menuEntries ??= collectMenuEntries(this.menuService);
        const menuHits = fuzzyLookup(query, this.cache.menuEntries, (e) => e.label);
        return [...appHits, ...menuHits].slice(0, MAX_RESULTS);
    }

    /** Same URL as Odoo's own menus, so middle- and Ctrl-click open the right page. */
    itemHref(item) {
        const { actionPath, actionID } = item.menu;
        return `/odoo/${actionPath || "action-" + actionID}`;
    }

    /** Number of grid columns, read from the rendered CSS grid. */
    get columns() {
        if (this.isSearching || !this.gridRef.el) {
            return 1;
        }
        const template = getComputedStyle(this.gridRef.el).gridTemplateColumns;
        return Math.max(1, template.split(" ").filter(Boolean).length);
    }

    /** Highlight follows the keyboard, or the top hit while searching. */
    get showActive() {
        return this.state.keyboardNav || this.isSearching;
    }

    isActiveIndex(index) {
        return this.showActive && index === this.state.activeIndex;
    }

    itemDomId(item) {
        return `o_ow_launcher_item_${item.id}`;
    }

    /** The highlighted item, announced by screen readers (combobox pattern). */
    get activeDescendant() {
        const item = this.showActive && this.items[this.state.activeIndex];
        return item ? this.itemDomId(item) : false;
    }

    /** Announced through a live region while searching. */
    get statusText() {
        if (!this.isSearching) {
            return "";
        }
        const count = this.items.length;
        return count ? _t("Results: %s", count) : _t("No apps or menus match your search.");
    }

    move(delta) {
        const count = this.items.length;
        if (!count) {
            return;
        }
        const wasShown = this.showActive;
        this.state.keyboardNav = true;
        if (!wasShown) {
            // First arrow press only reveals the highlight on the first item.
            return;
        }
        const next = this.state.activeIndex + delta;
        this.state.activeIndex = Math.min(count - 1, Math.max(0, next));
    }

    onWindowKeydown(ev) {
        if (!this.launcherState.isOpen) {
            return;
        }
        if (this.rootRef.el && !this.isActive) {
            return; // a dialog is open on top of the launcher
        }
        if (ev.key === "Escape") {
            // Not a hotkey: components mounted while the launcher was open
            // (chat windows, dropdowns) bind their own Escape to it, and the
            // newest hotkey wins. The launcher is modal, so Escape is ours.
            ev.preventDefault();
            ev.stopPropagation();
            this.launcher.close();
            return;
        }
        const input = this.inputRef.el;
        if (input && ev.target === input) {
            return;
        }
        const printable = ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey;
        if (!printable || (ev.key === " " && isOnButton(ev.target))) {
            return;
        }
        // Take the key ourselves: works even before the field is rendered,
        // and keeps the page's own search bar from receiving it.
        ev.preventDefault();
        ev.stopPropagation();
        this.state.query += ev.key;
        this.state.activeIndex = 0;
        input?.focus();
    }

    onInput(ev) {
        this.state.query = ev.target.value;
        this.state.activeIndex = 0;
    }

    openActive() {
        if (!this.showActive) {
            return;
        }
        const item = this.items[this.state.activeIndex];
        if (item) {
            this.openItem(item);
        }
    }

    /** The launcher closes by itself once the action is loaded (see the service). */
    async openItem(item) {
        await this.menuService.selectMenu(item.menu);
    }

    // Swipe down (from the top of the list) closes the launcher, like a sheet.
    onTouchStart(ev) {
        const grid = this.gridRef.el;
        this.swipe =
            ev.touches.length === 1 && (!grid || grid.scrollTop <= 0)
                ? { x: ev.touches[0].clientX, y: ev.touches[0].clientY, dy: 0 }
                : null;
    }

    onTouchMove(ev) {
        if (!this.swipe) {
            return;
        }
        const dx = ev.touches[0].clientX - this.swipe.x;
        const dy = ev.touches[0].clientY - this.swipe.y;
        if (dy < 0 || Math.abs(dx) > dy) {
            this.swipe = null; // scrolling or a sideways gesture
            this.setDragOffset(0);
            return;
        }
        this.swipe.dy = dy;
        this.setDragOffset(dy);
    }

    onTouchEnd() {
        const dy = this.swipe?.dy || 0;
        this.swipe = null;
        this.setDragOffset(0);
        if (dy > SWIPE_CLOSE_DISTANCE && this.launcher.canClose) {
            this.launcher.close();
        }
    }

    setDragOffset(dy) {
        const el = this.rootRef.el;
        if (el) {
            // Follow the finger with resistance, and fade a bit.
            el.style.transform = dy ? `translateY(${dy * 0.5}px)` : "";
            el.style.opacity = dy ? String(Math.max(0.5, 1 - dy / 600)) : "";
        }
    }

    onBackdropClick(ev) {
        if (ev.target === ev.currentTarget) {
            this.launcher.close();
        }
    }

    initials(name) {
        return name
            .split(/\s+/)
            .slice(0, 2)
            .map((word) => word[0] || "")
            .join("")
            .toUpperCase();
    }
}
