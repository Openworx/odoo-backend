# Copyright 2026 Openworx.nl
# License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl-3.0).
{
    "name": "OW Web Responsive",
    "summary": "App launcher and dark mode for the Odoo Community backend",
    "version": "19.0.1.0.1",
    "category": "Themes/Backend",
    "author": "Openworx.nl",
    "website": "https://openworx.nl",
    "license": "LGPL-3",
    "images": ["static/description/screenshot_launcher_light.png"],
    "depends": ["web"],
    "data": [],
    "assets": {
        # Brand colors: loaded before Odoo's own variables so they take precedence.
        "web._assets_primary_variables": [
            (
                "before",
                "web/static/src/scss/primary_variables.scss",
                "ow_web_responsive/static/src/scss/primary_variables.scss",
            ),
        ],
        "web._assets_backend_helpers": [
            (
                "before",
                "web/static/src/scss/bootstrap_overridden.scss",
                "ow_web_responsive/static/src/scss/backend_variables.scss",
            ),
        ],
        # static/src/scss/ holds the files for the variable, helper and dark
        # bundles only, so it is not globbed here.
        "web.assets_backend": [
            "ow_web_responsive/static/src/app_launcher/**/*",
            "ow_web_responsive/static/src/navbar/**/*",
            "ow_web_responsive/static/src/color_scheme/**/*",
            "ow_web_responsive/static/src/webclient/**/*",
        ],
        "web.assets_tests": [
            "ow_web_responsive/static/tests/tours/**/*",
        ],
        # Dark mode: Community serves these bundles when
        # ir.http.color_scheme() returns "dark"; we feed them a dark palette.
        "web.assets_web_dark": [
            (
                "before",
                "ow_web_responsive/static/src/scss/primary_variables.scss",
                "ow_web_responsive/static/src/scss/dark_variables.scss",
            ),
            (
                "after",
                "web/static/src/scss/bootstrap_overridden.scss",
                "ow_web_responsive/static/src/scss/dark_bootstrap_variables.scss",
            ),
            "ow_web_responsive/static/src/scss/dark_components.scss",
        ],
        "web.assets_backend_lazy_dark": [
            (
                "before",
                "ow_web_responsive/static/src/scss/primary_variables.scss",
                "ow_web_responsive/static/src/scss/dark_variables.scss",
            ),
            (
                "after",
                "web/static/src/scss/bootstrap_overridden.scss",
                "ow_web_responsive/static/src/scss/dark_bootstrap_variables.scss",
            ),
        ],
    },
    "installable": True,
    "application": False,
}
