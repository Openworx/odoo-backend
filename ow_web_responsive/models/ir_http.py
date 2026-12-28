# Copyright 2026 Openworx.nl
# License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl-3.0).

from odoo import models
from odoo.http import request

#: Cookie written by the browser when the user follows the OS color scheme.
SYSTEM_SCHEME_COOKIE = "ow_system_scheme"
#: Cookie read by Community's own JS (lazy view bundles, graph colors, code
#: editor) to know whether the page is dark. We keep it in sync.
ACTIVE_SCHEME_COOKIE = "color_scheme"


class IrHttp(models.AbstractModel):
    _inherit = "ir.http"

    def _ow_web_responsive_preference(self):
        """Return the stored preference of the current user: system/light/dark."""
        user = self.env.user
        if not user or user._is_public():
            return "system"
        settings = user.sudo().res_users_settings_ids[:1]
        return settings.backend_color_scheme or "system"

    def color_scheme(self):
        """Pick the asset bundle (light or dark) the web client is served with.

        An explicit user choice wins; otherwise we use the scheme the browser
        reported through a cookie (see color_scheme_service.js).
        """
        default = super().color_scheme()
        if not request:
            return default
        preference = self._ow_web_responsive_preference()
        if preference in ("light", "dark"):
            return preference
        reported = request.httprequest.cookies.get(SYSTEM_SCHEME_COOKIE)
        return reported if reported in ("light", "dark") else default

    def _ow_web_responsive_sync_cookie(self, scheme):
        """Keep Community's ``color_scheme`` cookie in line with the page.

        The cookie is only written for dark pages, and only for the browser
        session: nothing clears it once this module is uninstalled, and a
        stale "dark" value would make Community load dark lazy assets (graph
        labels, pivot) into a light page. Light pages drop the cookie.
        """
        if not request:
            return
        if scheme == "dark":
            # expires=None: Odoo's set_cookie() otherwise defaults to one year.
            request.future_response.set_cookie(
                ACTIVE_SCHEME_COOKIE, "dark", expires=None, samesite="Lax"
            )
        elif ACTIVE_SCHEME_COOKIE in request.httprequest.cookies:
            # FutureResponse has no delete_cookie(): expire it instead.
            request.future_response.set_cookie(
                ACTIVE_SCHEME_COOKIE, "", max_age=0, expires=0, samesite="Lax"
            )

    def session_info(self):
        info = super().session_info()
        # self.env, not request.env: /web/session/authenticate calls this with
        # its own environment, and request.env is None without a database.
        if request and self.env.user._is_internal():
            active = self.color_scheme()
            info["ow_web_responsive"] = {
                "color_scheme_preference": self._ow_web_responsive_preference(),
                "active_color_scheme": active,
            }
            self._ow_web_responsive_sync_cookie(active)
        return info
