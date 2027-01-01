# Checks before a commit

Run `npm run dev` and open http://localhost:3000. Tick the items in order. If something is wrong, write down the item number.

## N. Home page

- [ ] **N1.** The home page shows all pictures, and the menu opens and closes.
- [ ] **N2.** Classic opens the design studio with a green dial.
- [ ] **N3.** Yacht opens a watch in that style with three suggestions.
- [ ] **N4.** Upload a photo opens the design studio with the colours found.
- [ ] **N5.** Change a part, go to the home page and click My design: the change is still there.

Check sections A-D in the design studio on the **Chronograph** watch (the switch is at the top of the list).

## A. Configurator

- [ ] **A1.** The watch is visible, turns with the mouse and zooms with the wheel.
- [ ] **A2.** The Angle, Front, Side and Clasp buttons change the view.
- [ ] **A3.** The bezel, hand and strap colours change on the model.
- [ ] **A4.** Clicking the bezel on the model opens the Case tab with Bezel.
- [ ] **A5.** Copy link: the link opens the same build in a new tab.
- [ ] **A6.** Take apart spreads the watch into parts, and Put together brings it back.
- [ ] **A7.** Strap type and Hand shape change the watch on the model, and the dial says NAME.

## B. Compatibility

- [ ] **B1.** At first, the bottom of the page says This watch can be made.
- [ ] **B2.** On the Case tab choose Case **38 mm**. The bottom changes to This watch cannot be made.
- [ ] **B3.** See why shows the reason: the movement needs 7.2 mm, and the case has 7 mm inside.
- [ ] **B4.** The button Movement: Slim hand-wound + Dial: No date + Hand length: Short fixes everything at once.
- [ ] **B5.** Dial **Enamel, made to order** with the 40 mm case gives The watchmaker has to decide.
- [ ] **B6.** Strap type **Leather** with the 40 mm case shows a warning about water, but the watch can still be sent.

## C. Unusual requests

Click Start again and type `navy strap, engraving on the case back`, then click Check request.

- [ ] **C1.** The answer for navy strap is Can be made, and the Use this button changes the strap.
- [ ] **C2.** The answer for engraving is Needs the watchmaker, and the Add to my order button adds the request.
- [ ] **C3.** The request `slim movement` gives Cannot be made and explains the problem with the date.

## D. Customer and watchmaker

- [ ] **D1.** Send to watchmaker: the form is not sent with an invalid email.
- [ ] **D2.** With a valid email, order DA-0001 opens.
- [ ] **D3.** Open as the watchmaker shows the same parts and request.
- [ ] **D4.** Approve is not available until the request is answered.
- [ ] **D5.** Click a part and write a comment: Leave a mark puts a number on the model.
- [ ] **D6.** Offer a replacement: the customer sees the old and new options side by side.
- [ ] **D7.** The customer clicks Accept, the watchmaker clicks Approve, and the status becomes Approved.
- [ ] **D8.** Under Versions, the first version opens with the old parts.
- [ ] **D9.** Change the watch after approval needs the watchmaker's decision again.

## G. Classic watch

- [ ] **G1.** The design studio opens with the Classic watch, and the switch changes it to Chronograph and back.
- [ ] **G2.** Case size 38 mm makes the watch smaller, and the site explains what does not fit.
- [ ] **G3.** The dial, markers, hand shape and strap change. Steel bracelet hides the strap colour choice.
- [ ] **G4.** The Clasp view shows the movement. Automatic and Slim look different.

## H. Matching a style

- [ ] **H1.** Open Match a style. Car, then Green roadster: three suggestions appear, and clicking one shows the watch in 3D.
- [ ] **H2.** Own colours: two colours of your own give new suggestions.
- [ ] **H3.** Photo: upload a photo of a car or a room. The colours found look like the photo.

## S. Shop

- [ ] **S1.** Menu, then Watches: all pictures load, and the brand buttons filter the list.
- [ ] **S2.** Send an order. In the watchmaker room, tab Shop, confirm it. The customer page shows the order as confirmed.
- [ ] **S3.** Customise it: pick an idea and send. The watchmaker sends an offer with a price, and the customer accepts it.
- [ ] **S4.** See it from every side: the small pictures and the 3D button change the view, and Customise in 3D opens the design studio.
- [ ] **S5.** Every watch page with a photo credits its author.

## P. Photo studio

- [ ] **P1.** In the design studio, Take a photo opens the photo studio with the same watch.
- [ ] **P2.** Turn the watch, move Tilt, choose a place and take a photo. The photo shows the same as the stage, and Download saves it.
- [ ] **P3.** With the Cloudflare keys: Make it realistic gives a new photo within a minute.

## E. Phone and errors

- [ ] **E1.** In Chrome: F12, then the phone icon. The watch is at the top, the list scrolls and nothing is cut off. Customize your watch folds the list away.
- [ ] **E2.** The Console tab has no red errors.

## F. Just before the commit

- [ ] **F1.** `npm run check` finished without errors.
- [ ] **F2.** `git status` does not list `node_modules`, `.next`, `.idea` or `.env`.
- [ ] **F3.** The files contain no passwords, keys or other people's personal data.
