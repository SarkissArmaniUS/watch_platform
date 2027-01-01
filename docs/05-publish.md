# Publishing on Vercel

Do this after the code is on GitHub and the check in the **Actions** tab is green.

1. Open https://vercel.com/new and sign in with GitHub.
2. Give Vercel access only to the `watch_platform` repository and click **Import**.
3. Framework Preset should be detected as **Next.js**. Leave everything else as it is.
4. To show only our own Classic watch, open **Environment Variables** and add `NEXT_PUBLIC_PRODUCTS` with the value `classic`. To hide the shop, add `NEXT_PUBLIC_SHOP` with the value `off`.
5. Click **Deploy**.

After that, every push to `main` is published automatically, and every branch gets its own test link.

## Check on the published site

- [ ] The site opens on a computer and on your phone, and the watch turns smoothly.
- [ ] Build a watch, send it to the watchmaker and open the watchmaker room.
- [ ] Upload a photo from the phone.
- [ ] https://securityheaders.com shows the security headers.

Do not run load tests or penetration tests on Vercel: load tests are allowed only with Vercel's consent, and penetration tests are forbidden.

## Realistic AI photos

1. Create a free account on https://dash.cloudflare.com and stay on the free Workers plan.
2. Open **Workers AI**, then **Use REST API**. Copy the **Account ID** and create a **Workers AI API token**.
3. In Vercel open **Settings**, **Environment Variables** and add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Mark the token as sensitive. Never write it in the code, in a chat or in GitHub.
4. Press **Redeploy**: the page reads the keys when the site is built.

To try it on your computer, put the same two lines into a file called `.env.local` and start `npm run dev` again. Git ignores this file.

## Good to know

- The free Hobby plan is fine while this is a portfolio project. Before offering it to companies you will need Pro, $20 a month.
- Orders are stored in the visitor's browser. You will not see an order that someone else created on their computer.
- The `/master` page is open to everyone, but it shows only orders from the same browser.
