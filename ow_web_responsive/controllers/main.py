# Copyright 2026 Openworx.nl
# License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl-3.0).

from odoo.exceptions import UserError
from odoo.http import Controller, request, route

from ..models.res_users_settings import COLOR_SCHEMES


class OwWebResponsiveController(Controller):
    @route("/ow_web_responsive/color_scheme", type="jsonrpc", auth="user")
    def set_color_scheme(self, scheme):
        if scheme not in dict(COLOR_SCHEMES):
            raise UserError(request.env._("Unknown color scheme: %s", scheme))
        settings = request.env["res.users.settings"]._find_or_create_for_user(request.env.user)
        settings.sudo().backend_color_scheme = scheme
        ir_http = request.env["ir.http"]
        active = ir_http.color_scheme()
        ir_http._ow_web_responsive_sync_cookie(active)
        return {
            "color_scheme_preference": scheme,
            "active_color_scheme": active,
        }
