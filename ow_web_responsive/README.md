# OW Web Responsive (Odoo 19)

A backend theme written from scratch on top of Odoo Community's `web` module.

## Features
- **App launcher**: a full-screen home screen with app tiles, a greeting and
  search across apps and menus. Keyboard: arrow keys, Enter, Esc, `Alt+H`.
  Opens at `/odoo` (no action in the URL) and from the navbar button.
  On mobile, "All Apps" in the sidebar opens it too.
- **Light/dark switch**: a sun/moon button in the navbar flips between light
  and dark in one click.
- **Dark mode**: user menu → *Appearance* offers *Follow system*, *Light*
  and *Dark*. The choice is stored per user (`res.users.settings`);
  "Follow system" reads the OS setting from the browser. When the OS switches
  while Odoo is open, the new colors appear on the next page load.
- **Branding**: change the colors in `static/src/scss/primary_variables.scss`
  (light) and `static/src/scss/dark_variables.scss` (dark).

## Install
Copy `ow_web_responsive` into your addons path, update the apps list and install
"OW Web Responsive". It depends only on `web`.

## Accessibility

Built for WCAG 2.2 AA in the backend, light and dark:

- Text at 4.5:1 or more and control borders at 3:1 or more. This covers links,
  muted text, placeholders, `text-success/info/warning/danger`, text on
  colored badges and buttons, unread counters and checkbox borders, including
  a few spots where Odoo itself falls short.
- The app launcher is a modal dialog with a combobox and listbox. Arrow keys
  move through the apps, screen readers announce the highlighted app and the
  number of results, and focus returns to the navbar button on close.
- Visible focus indicators, targets of at least 24×24 px, and less animation
  when the system asks for it.

Odoo core still dims some text with `opacity-25`/`opacity-50`, for example zero
values in Fleet and days of other months in the Time Off calendar. The website
frontend is out of scope.

## Translations

`i18n/` holds the template (`ow_web_responsive.pot`) and complete translations
for Arabic, Catalan, Chinese (Simplified), Croatian, Danish, Dutch, French,
German, Italian, Polish, Portuguese, Brazilian Portuguese, Russian, Slovenian,
Spanish, Turkish and Ukrainian. Regional variants (e.g. `fr_BE`, `nl_BE`) fall
back to these. Regenerate the template after changing a translatable string:

```
odoo i18n export -d <db> -o ow_web_responsive.pot ow_web_responsive
```

## Tests

```
odoo -d <db> -u ow_web_responsive --test-tags /ow_web_responsive --stop-after-init
```

The tour test needs Chrome or Chromium and the `websocket-client` Python
package on the server.

## Uninstall

Uninstall from Apps as usual. Odoo's own `color_scheme` browser cookie is only
set for dark pages and only for the browser session, so a user who used dark
mode may see dark graph labels on a light page until the browser restarts.

## License
LGPL-3. Update `author` in `__manifest__.py` and the copyright lines.
