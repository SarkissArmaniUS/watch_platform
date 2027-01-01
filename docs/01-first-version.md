# First version: watch configurator

Date: 31 December 2026. Status: draft for review.

## What it is

A demo to show to small watch companies. The customer builds a watch from the company's parts, sees it in 3D and learns at once whether it can be made. The finished build goes to the watchmaker, who approves it or sends it back.

The brand in the demo is made up. The name on the site is **NAME** until a company's name takes its place (`name` in `brands/demo-atelier.json`).

## What makes it different

1. **It explains instead of hiding.** A part that does not fit stays visible in the list, with the reason and a suitable replacement next to it.
2. **It accepts unusual requests.** The customer writes in their own words and gets an answer: "can be made", "needs the watchmaker" or "cannot be made".
3. **The watchmaker room.** The watchmaker marks a part on the 3D model and offers a replacement, the customer agrees, and the version history is kept.

## The customer's path

1. Opens the site and sees the watch at once, without registering.
2. Changes parts, turns the model and zooms in.
3. Sees the result of the check: "can be made", "the watchmaker has to decide" or "cannot be made", with the reason and a replacement.
4. If the option they want is missing, writes a request in their own words, for example "I want a green dial and an engraving on the case back".
5. Clicks "Send to watchmaker" and enters a name and email.
6. Gets a build number and a link to it.
7. If the watchmaker offered a replacement, sees it in 3D next to the old option and accepts or declines.

## The watchmaker room

1. The watchmaker opens the list of orders.
2. Sees the same build in 3D, the parts list with article numbers, the result of every check and the customer's requests.
3. Clicks a part directly on the model and leaves a mark on it with a comment.
4. Offers a replacement from the catalogue. The replacement goes through the same rules, and an impossible one cannot be offered.
5. Answers unusual requests: "we can do it" or "we cannot do it", with an explanation.
6. Approves the build or sends it back to the customer.

**Version history.** Every change creates a new version, and old versions never change. It shows who changed what, and when. Approval applies to one specific version. If anything changes after that, the build has to be approved again.

**Statuses:** new, waiting for the customer, waiting for the watchmaker, approved, declined.

## What can be changed

| Part | Options in the demo | What changes in 3D |
|---|---|---|
| Case | 40 mm, 38 mm | shape and size |
| Bezel | steel, gold, black | material |
| Dial | with date, no date; 3 colours | texture |
| Hands | long, short | shape |
| Strap | leather, rubber, steel bracelet | shape and material |
| Movement | automatic with date, slim hand-wound | not visible, affects the check |

## Part data

All numbers below are **made up** and exist only to make the demo work. For a real company, its own data replaces them.

**Cases**

| Article | Movement seat, Ø mm | Dial seat, Ø mm | Inner height, mm | Lug width, mm | Water resistance, m |
|---|---|---|---|---|---|
| CASE-40 | 26.0 | 31.5 | 8.0 | 20 | 100 |
| CASE-38 | 26.0 | 29.5 | 7.0 | 18 | 50 |

**Movements**

| Article | Ø mm | Height, mm | Date |
|---|---|---|---|
| MOV-AUTO | 25.6 | 4.6 | yes |
| MOV-SLIM | 23.3 | 2.5 | no |

**Hands** (minute hand length): HANDS-L 14.0 mm, HANDS-S 12.5 mm.

**Dials:** 0.4 mm thick, 31.5 or 29.5 mm in diameter to match the case.

**Straps:** 20 or 18 mm wide.

## Check rules

Code makes the decision, not AI. The same build always gets the same answer.

| No. | Rule | If it is not met |
|---|---|---|
| R1 | Movement Ø is not larger than its seat in the case | cannot be made |
| R2 | Movement + dial 0.4 + hands 1.9 + clearance 0.3 is not higher than the inner height of the case | cannot be made |
| R3 | Dial Ø equals its seat in the case (±0.05 mm) | cannot be made |
| R4 | The minute hand is not longer than the dial radius minus 1.0 mm | cannot be made |
| R5 | A date window is present only with a movement that has a date | cannot be made |
| R6 | Strap width equals lug width | cannot be made |
| R7 | Leather strap with a case that is water resistant to 100 m or more | warning: leather is not for water |
| R8 | The margin in R2 or R4 is less than 0.1 mm | the watchmaker has to decide |

Any part that lacks a required size in the catalogue gives "the watchmaker has to decide", not "can be made".

### Test examples

| Build | Calculation | Answer |
|---|---|---|
| CASE-40 + MOV-AUTO + HANDS-L | height 7.2 ≤ 8.0; hand 14.0 ≤ 14.75 | can be made |
| CASE-38 + MOV-AUTO | height 7.2 > 7.0 | cannot be made, offer MOV-SLIM or CASE-40 |
| CASE-38 + MOV-SLIM + HANDS-S | height 5.1 ≤ 7.0; hand 12.5 ≤ 13.75 | can be made |
| CASE-38 + MOV-SLIM + HANDS-L | hand 14.0 > 13.75 | cannot be made, offer HANDS-S |
| MOV-SLIM + dial with date | the movement has no date | cannot be made, offer a dial without a date |

These examples will become automated tests.

## Unusual requests

A request is split into separate items, and each one gets its own answer.

| Request | Answer | Why |
|---|---|---|
| In the catalogue and passes the rules | can be made | the site offers to apply it at once |
| In the catalogue but does not pass the rules | cannot be made | we show the rule and a replacement |
| Not in the catalogue: engraving, a special colour, the customer's own drawing | needs the watchmaker | the request goes to the watchmaker with the build |
| Unclear | needs the watchmaker | the site asks for details or passes it on as written |

Only the rules answer "can be made" and "cannot be made". AI only translates the customer's words into catalogue parts. If it is not sure, the watchmaker decides.

**Without paid AI,** the demo recognises requests by keywords and prepared examples, and sends everything else to the watchmaker. Only live AI can really understand free text, and its requests are paid for separately.

## The role of AI

- Explains the result to the customer in plain words and offers a replacement from the list the code produced.
- Splits unusual requests into items.
- Cannot change "cannot be made" to "can be made".
- In the first version the texts are ready-made, with no requests to paid AI. Live AI is connected later.

## What the watchmaker receives

Not a new 3D file but a list of parts. The site uses it to build the same model.

```json
{
  "id": "DA-0001",
  "catalogVersion": "demo-1",
  "parts": {
    "case": "CASE-40",
    "bezel": "BEZEL-STEEL",
    "dial": "DIAL-315-DATE-BLUE",
    "hands": "HANDS-L",
    "strap": "STRAP-20-RUBBER",
    "movement": "MOV-AUTO"
  },
  "check": { "result": "needs_master", "failed": [], "warnings": [] },
  "requests": [
    { "text": "engraving on the case back", "answer": "needs_master", "masterReply": null }
  ],
  "notes": [],
  "version": 1,
  "history": [],
  "customer": { "name": "...", "email": "..." },
  "status": "new"
}
```

This is a simplified example. The exact format is described in `lib/orders.ts`.

`catalogVersion` makes sure that an old order does not change after the catalogue is updated.

## Setup for a company

A separate folder for each company: name, logo, colours, texts, parts catalogue and 3D files. The site code is shared. The interface is in English first; German and French are added as translation files.

## Watches in the demo

**Classic** is built in code (`lib/classic-watch.ts`) from the sizes in the tables above. The 38 and 40 mm case, dial, markers, hands, strap, bracelet and the movement behind the glass really change on the model. It contains no third-party models or logos.

| What changes | Options |
|---|---|
| Case, bezel, hands and markers | steel, gold tone, rose tone, black |
| Dial colour | 7 colours |
| Markers | batons, dots, numerals |
| Hand shape | leaf, baton, dauphine |
| Strap | leather or rubber in 8 colours, steel bracelet |

**Chronograph** is made from a ready-made model (`public/models/watch.glb`). It is split into 24 parts, and the **Take apart** button spreads them out. The strap (rubber, leather, bracelet), hand shape and length, case size, date display and movement change on the model, together with the colours. The movement, the leather strap, the bracelet and the other hands are drawn in code (`lib/chronograph.ts`). The dial says NAME instead of a brand; change `dialName` in the catalogue to replace it. `assets/source/chronograph-parts.glb` holds the parts of the ready-made model as separate objects for Blender. Its shape looks like a Casio G-Shock, so **it is better not to show it to Swiss companies**. The authors are credited in `ATTRIBUTION.md` and on the site.

## Design

The look comes from the Figma Make file "Custom Watch Platform": white and stone backgrounds, one green accent, the Manrope font, round buttons. The colours are in `brands/demo-atelier.json`, so a company can have its own.

- The home page and the photos follow the design. The Chronograph photo shows another watch than the 3D model behind it; replace one of them before a presentation.
- The design studio, the order page and the watchmaker room keep all their functions. Parts are grouped into six tabs (`group` in the catalogue).
- Find out where the photos in `public/images/` come from and whether they may be used before the site is offered to a company.

## The shop

`/watches` shows real watches of well-known brands next to our own Classic. Every watch can be ordered as it is or customised.

- **Main example:** our own Chronograph, a watch in the style of a G-Shock, stands at the top with pictures from six sides and the 3D model. Its pictures `chronograph-*.webp` were made from the model. The other watches are marked as examples and are not for sale.
- **Order:** the customer leaves a name and email, and the watchmaker confirms or declines.
- **Customise:** the customer picks ideas (strap, engraving, dial, hands, bezel) or describes their own. The watchmaker answers with a price, and the customer accepts or refuses. Our own Classic is changed at once, in 3D.
- The customer can ask for work on a watch they already have. Changing a branded watch for its owner and selling a changed branded watch are different things in law: see the note under the form, and ask a lawyer before doing this for real.
- Prices are made up, nothing is sold and nothing is sent. The photos have free licences and are credited.
- Hide the shop before a presentation to a watch company: `NEXT_PUBLIC_SHOP=off`.

## The photo studio

`/photo` shows the watch the customer built. They turn and tilt it, choose a place and take a photo.

- **Photo from 3D:** made in the browser at 1120 x 1400 pixels, free and without limits.
- **Realistic AI photo:** our server sends two small copies of that photo and the names of the parts to Cloudflare Workers AI (FLUX.2 klein 4B). One photo costs about 110 to 130 of the 10,000 free units a day, so about 80 photos a day are free. On the free plan Cloudflare refuses further photos instead of charging.
- The key stays on the server. A visitor can choose only from our places and parts, so the key cannot be used for other pictures. One visitor gets about six AI photos an hour.
- The AI draws a new picture, so small details can differ from the watch. The page says so. Use the photo from 3D when every detail matters.
- Gemini was checked in January 2027: its API has no free plan for pictures.

## Matching a style

The customer picks a category (car, interior, café, yacht, aviation), their own colours, or uploads a photo. The site suggests three Classic versions: in tone, with an accent, and quiet.

- Suggestions use only parts from the catalogue and always pass the compatibility rules.
- The photo is processed on the customer's device and is not sent anywhere.
- Lighting distorts colours, so the customer picks the exact shade from the catalogue.
- Categories are named after styles, not well-known brands: other companies' names and logos must not be shown as if they were partners. A company can enter its own colours.

## When the first version is ready

- All parts in the table can be changed, and all test examples give the right answer.
- Every part that does not fit shows a reason and a replacement.
- A request from each row of the "Unusual requests" table gets the right answer.
- The order opens for the watchmaker with the same parts and requests.
- The full circle works: a mark on a part, a replacement, the customer's agreement, approval. The history shows every version.
- Speed goals: the watch is visible within 3 seconds on an ordinary phone on 4G, rotation runs at 30 frames per second or more, 3D files are up to 2 MB.
- A basic security check has been passed on a local copy.
- A second made-up brand can be connected without changing the code.

## What the first version will not have

Payments, prices, real registration, a database, real emails, free drawing of shapes, or 3D services other than watches. Orders are stored in the browser, so the watchmaker room shows them only in the same browser. That is enough for a presentation to a company: both roles open on one screen.
