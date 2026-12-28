# Copyright 2026 Openworx.nl
# License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl-3.0).

from unittest.mock import patch

from odoo.tests import HttpCase, new_test_user, tagged
from odoo.tests.common import JsonRpcException

ROUTE = "/ow_web_responsive/color_scheme"
DARK_BUNDLE = "web.assets_web_dark"


@tagged("post_install", "-at_install")
class TestColorScheme(HttpCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.user = new_test_user(cls.env, login="ow_scheme_user", groups="base.group_user")

    def setUp(self):
        super().setUp()
        self.authenticate("ow_scheme_user", "ow_scheme_user")

    def _settings(self):
        return self.env["res.users.settings"].sudo().search([("user_id", "=", self.user.id)])

    def _set(self, scheme):
        return self.make_jsonrpc_request(ROUTE, {"scheme": scheme})

    def _webclient(self):
        response = self.url_open("/odoo")
        self.assertEqual(response.status_code, 200)
        return response

    def _cookie(self, name):
        return self.opener.cookies.get(name)

    def test_default_follows_system_and_is_light(self):
        page = self._webclient().text
        self.assertNotIn(DARK_BUNDLE, page)
        self.assertRegex(page, r'"color_scheme_preference":\s*"system"')
        self.assertIsNone(self._cookie("color_scheme"))

    def test_choose_dark(self):
        result = self._set("dark")
        self.assertEqual(result, {"color_scheme_preference": "dark", "active_color_scheme": "dark"})
        self.assertEqual(self._settings().backend_color_scheme, "dark")
        self.assertEqual(self._cookie("color_scheme"), "dark")
        cookie = next(c for c in self.opener.cookies if c.name == "color_scheme")
        self.assertIsNone(cookie.expires, "the dark cookie must only live for the browser session")
        self.assertIn(DARK_BUNDLE, self._webclient().text)

    def test_choose_light_drops_cookie(self):
        self._set("dark")
        result = self._set("light")
        self.assertEqual(result["active_color_scheme"], "light")
        self.assertIsNone(self._cookie("color_scheme"))
        self.assertNotIn(DARK_BUNDLE, self._webclient().text)

    def test_light_page_drops_stale_cookie(self):
        """A dark cookie left behind (e.g. by an older version) is removed."""
        self.opener.cookies.set("color_scheme", "dark")
        set_cookies = self._webclient().raw.headers.getlist("Set-Cookie")
        expiry = next(c for c in set_cookies if c.startswith("color_scheme="))
        self.assertTrue(expiry.startswith("color_scheme=;"))
        self.assertIn("Max-Age=0", expiry)

    def test_system_follows_browser(self):
        self._set("system")
        self.opener.cookies.set("ow_system_scheme", "dark")
        self.assertIn(DARK_BUNDLE, self._webclient().text)
        self.opener.cookies.set("ow_system_scheme", "light")
        self.assertNotIn(DARK_BUNDLE, self._webclient().text)

    def test_explicit_choice_beats_system(self):
        self.opener.cookies.set("ow_system_scheme", "dark")
        self._set("light")
        self.assertNotIn(DARK_BUNDLE, self._webclient().text)

    def test_unknown_scheme_rejected(self):
        self._set("dark")
        with self.assertRaises(JsonRpcException), self.assertLogs("odoo.http", "WARNING"):
            self._set("purple")
        self.assertEqual(self._settings().backend_color_scheme, "dark")

    def test_requires_login(self):
        self.authenticate(None, None)
        with self.assertRaises(JsonRpcException), self.assertLogs("odoo.http", "WARNING"):
            self._set("dark")

    def test_authenticate_without_database(self):
        """API clients can log in when the request itself has no database.

        That is the case on a server with several databases and no dbfilter.
        """
        self.opener.cookies.pop("session_id")
        with patch("odoo.http.router.db_list", return_value=[self.env.cr.dbname, "other"]):
            info = self.make_jsonrpc_request(
                "/web/session/authenticate",
                {
                    "db": self.env.cr.dbname,
                    "login": "ow_scheme_user",
                    "password": "ow_scheme_user",
                },
            )
        self.assertEqual(info["uid"], self.user.id)
        self.assertEqual(info["ow_web_responsive"]["color_scheme_preference"], "system")
