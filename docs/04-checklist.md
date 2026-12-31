# Checks before a commit

Run `npm run dev` and open http://localhost:3000. Tick the items in order. If something is wrong, write down the item number.

Check sections A-D on the **Chronograph** watch (the switch is at the top of the list).

## A. Configurator

- [ ] **A1.** The watch is visible, turns with the mouse and zooms with the wheel.
- [ ] **A2.** The Angle, Front, Side and Clasp buttons change the view.
- [ ] **A3.** The bezel, hand and strap colours change on the model.
- [ ] **A4.** Clicking the bezel on the model highlights Bezel in the list.
- [ ] **A5.** Copy link: the link opens the same build in a new tab.
- [ ] **A6.** Take apart spreads the watch into parts, and Put together brings it back.
- [ ] **A7.** Strap type and Hand shape change the watch on the model, and the dial says NAME.

## B. Compatibility

- [ ] **B1.** At first, the bottom of the page says This watch can be made.
- [ ] **B2.** Choose Case **38 mm**. The bottom changes to This watch cannot be made.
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

- [ ] **G1.** The site opens with the Classic watch, and the switch changes it to Chronograph and back.
- [ ] **G2.** Case size 38 mm makes the watch smaller, and the site explains what does not fit.
- [ ] **G3.** The dial, markers, hand shape and strap change. Steel bracelet hides the strap colour choice.
- [ ] **G4.** The Clasp view shows the movement. Automatic and Slim look different.

## H. Matching a style

- [ ] **H1.** Car, then Green roadster: three suggestions appear, and clicking one shows the watch in 3D.
- [ ] **H2.** Own colours: two colours of your own give new suggestions.
- [ ] **H3.** Photo: upload a photo of a car or a room. The colours found look like the photo.

## E. Phone and errors

- [ ] **E1.** In Chrome: F12, then the phone icon. The watch is at the top, the list scrolls and nothing is cut off.
- [ ] **E2.** The Console tab has no red errors.

## F. Just before the commit

- [ ] **F1.** `npm run check` finished without errors.
- [ ] **F2.** `git status` does not list `node_modules`, `.next`, `.idea` or `.env`.
- [ ] **F3.** The files contain no passwords, keys or other people's personal data.
