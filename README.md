# AC/DC

Web shop for old-style sewing machines, in Dutch, German and English.

## Start

Needs Node.js 24 or newer. There is nothing to install.

```powershell
npm start
```

Then open http://localhost:3000.

## What is in it

- Three machines: Amalia 1892 (hand crank), Wilhelmina 1910 (treadle), Marlene 1955 (electric).
- 3D view with a choice of paint colour (presets or any colour) and decoration colour. The machines sew: needle, thread,
  wheels, treadle and cloth move, and a button stops them.
- A long front page with a banner, a section for each machine, promotions, accessories, "how it works" and questions.
- Accessories that customers order together with a machine.
- Customer accounts, an order page and "My orders".
- Admin page: all orders with who ordered what, order details and status, all customers and their details.

## Admin login

On first start an admin account `admin@acdc.test` is created with a random password.
Both are written to `data/admin-login.txt`. Log in through the normal "Log in" page.

To choose the password yourself, set `ADMIN_PASSWORD` before the very first start.

## Data

Everything is stored in `data/shop.db` (SQLite). Deleting the `data` folder resets the shop.

## Where to change things

| What | File |
| --- | --- |
| Prices, colours, countries, accessories | `public/js/catalog.js` |
| Texts in the three languages, including the promotions | `public/js/i18n.js` |
| Front page layout | `public/js/home.js` |
| 3D shapes of the machines | `public/js/machines.js` |
| 3D shapes of the accessories | `public/js/accessories.js` |
| Wood, cloth and gold decoration | `public/js/textures.js` |
| Lighting and camera | `public/js/viewer.js` |
| Server and database | `server/` |

## Tests

```powershell
npm test
```

## Before putting it online

This version runs on your own computer only. A public shop also needs HTTPS (and the `Secure` flag on the
session cookie), hosting, order confirmation email, password reset, a payment provider if you do not want
to work with invoices, and the legal pages (privacy, terms, returns).

The 3D library [three.js](https://threejs.org) (MIT licence) is included in `public/vendor`.
