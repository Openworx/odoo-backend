# Copyright 2026 Openworx.nl
# License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl-3.0).

from odoo.tests import HttpCase, tagged


@tagged("post_install", "-at_install")
class TestUi(HttpCase):
    def test_launcher_tour(self):
        self.start_tour("/odoo", "ow_web_responsive_launcher", login="admin")
