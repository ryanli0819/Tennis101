# Accounts: switching sign-in on

The website is a set of plain files, so someone else has to keep the accounts. The code is written for Google Firebase, whose free plan needs no card (checked 26 December 2026: 50,000 players a month, 20,000 saves a day, 150 password-reset e-mails a day). It has been tested against a stand-in server only, not yet against the real one.

## Ryan's part (about 10 minutes, needs a Google account)
1. Open https://console.firebase.google.com and create a project. Leave Google Analytics off.
2. **Authentication** → Get started → Sign-in method → turn on **Email/Password**. In Settings, set the password length to at least 8 and keep e-mail enumeration protection on.
3. **Firestore Database** → Create database → production mode. Under **Rules**, paste [firestore.rules](firestore.rules) and publish.
4. **Project settings** → Your apps → Web (`</>`) → register the app. It shows `apiKey` and `projectId`.
5. In the Google Cloud console → Credentials, limit that key to the website `https://imryanli.com/*` and to three services: Identity Toolkit, Token Service and Cloud Firestore.

These two values are not secrets: every Firebase website shows them, and the rules above protect the data. Never share a service-account key or your password.

## Then, in the code
1. Put `apiKey` and `projectId` into `CONFIG` in `src/profile/account.js`.
2. Add the three servers to `connect-src` in `index.html` (`tests/account.jsc.js` says which, and fails until both are done).
3. Try it for real: create an account, play, sign in on a second device, reset the password, delete the account. Try to read another player's document; it must be refused.
4. Update `SAFETY.md`: what is kept, by whom, and how to delete it.

## What is kept
E-mail (by Firebase Authentication) and one small document: nickname, best pro, XP, upgrades, matches played and won. "Delete my account" removes both. Many countries have extra rules for accounts of children under 13 to 16: decide who may sign up before switching it on.
