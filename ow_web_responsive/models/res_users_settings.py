# Copyright 2026 Openworx.nl
# License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl-3.0).

from odoo import fields, models

COLOR_SCHEMES = [
    ("system", "Follow system"),
    ("light", "Light"),
    ("dark", "Dark"),
]


class ResUsersSettings(models.Model):
    _inherit = "res.users.settings"

    backend_color_scheme = fields.Selection(
        COLOR_SCHEMES,
        string="Backend Color Scheme",
        default="system",
        required=True,
    )
