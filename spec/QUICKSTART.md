# Try it now: name, picture, speak, then score and levels

Written 8 Dec 2026 at about 10am MYT by the planning session (Claude), from the owner's message after trying the live site:

> "when I press the [See the] demo class and I click the on top left the arrow, it wouldn't go back. And also I think that by pressing try it now, it would right away start. And also start with the one that our main features, which is they can speak into it and it will verify. I think also no need multiple profile. Like they can just choose their logo and also enter their name and just start right away with that one main features. And then after they done, then only show like their score others levels."

The code is written by Claude Opus, as before. This goes **after slice 3 of `spec/REDESIGN.md` is live and before slices 4 and 5**. The owner's request outranks the restyle. The REDESIGN clock still holds: **nothing deploys after 11:15am**.

## Ship in this order (each part live and checked before the next)

| Part | What | Size |
| - | - | - |
| A | Demo class back arrow | one line |
| B | One child, name + picture, straight into the speaking check | the main change |
| C | Result screen: score, then the levels | one screen |

If B is not live and checked by 11:05, don't deploy it: ship A alone and tell the owner what was left out.

## A. The demo class back arrow

`src/screens/Teacher.tsx:155` has `back="/guru"`, and `App.tsx` renders the same demo `ClassView` for `/guru`, so the arrow reloads the page it is on. Change it to `back="/"`.

## B. One child, and Try it now starts the speaking straight away

**The flow on a first visit:** Landing → **Try it now** → one screen: type a name, pick a picture, press **Start** → the reading check (`/app/c/{id}/semak`): the child reads words aloud and ILMU marks each one → result screen (part C).

- **Reuse `NewProfile` (`src/screens/Profiles.tsx`) with `first`.** It already is the name + picture form, styled. Render it at `/app` when there is no profile, in place of `QuickStart`. Its button reads **Start** / **Mula** (reuse an existing string if one fits), and `create()` goes to `/app/c/${id}/semak` with `replace`, not to `/mula`.
- **Delete `QuickStart`,** the auto-made "Aina" that dropped a first visit into the letters lesson.
- **One child only.** No "Who is reading today?" picker and no "Add a child":
  - `/app` with a profile shows that child's home (`profiles[0]`). `/app/baru` with a profile does the same.
  - Remove both "Add a child" links in `src/screens/Parent.tsx` (lines 88 and 97). The parent area still renames the child and changes the picture.
  - A browser that already holds several profiles uses the first one. Don't delete saved data.
- **Try it now (`TryNow` in `src/screens/Landing.tsx`):**
  - no profile → `/app` (the name + picture screen)
  - a profile that has not done the check (`placed === false`) → `/app/c/${id}/semak`. The owner's own browser already holds an auto-made "Aina" with `placed: false`, so this is what he will see first; it must be the speaking check, not the old home.
  - a profile that has done the check → `/app/c/${id}/baca`, today's reading, straight away.
- **Back arrows that would loop now.** Once `/app` shows the child's home, an arrow pointing at `/app` from that home goes nowhere, the same bug as A. Fix each:
  - `src/screens/ChildHome.tsx:38` (the home) → `/`
  - `src/screens/Parent.tsx:37` and `:77` → the child's home if there is a profile, else `/`
  - `src/screens/Profiles.tsx:101` (`NewProfile`) → `/`
  - Then click every back arrow on the way through and confirm none lands on the screen it left.
- **Check that every screen from Start to the result is a speaking screen.** The check starts at r4 (two-syllable words, `listen` mode). After misses it steps down to r3 and r1, which are `echo` rungs; for a placement card `shared/lesson.ts:138` gives them only `hear` exercises (the voice says the key word, the child says it back). Confirm that on the live site with a wrong answer or two. If any tap-only screen appears, stop and tell the owner rather than redesigning the check.

## C. After the check: the score, then the levels

On the `placed` screen in `src/screens/Session.tsx` (about line 951), in this order:

1. **The score:** how many words the child read right out of how many, taken from the placement results the session already holds in `all.current` (count `good`). For example "You read 7 of 10 words right" / "Kamu baca betul 7 daripada 10 perkataan".
2. **The level it found** (today's headline and skill line).
3. **All the levels,** with the found one marked as the start. Reuse the list that the child's home or `StartChoice` already draws; don't build a new one. Tapping a level starts reading there (`/app/c/${id}/baca?rung=${rungId}`, which `Session` already reads).
4. One big button, **Keep reading** (existing `readNow`), to `/app/c/${id}/baca`.

The normal end-of-session screen (`Finish`) should also show the score line (`done.read` and `done.firstTry` are there) and a link to the levels on the child's home. If time is short, the `placed` screen comes first.

## Rules that still hold

- One action per screen. No red; a retry is amber with the loop icon.
- New text: a few words, each with a Malay version. Cards and the parent note stay Malay.
- Don't touch `src/engines.ts`, `src/store.ts`, `shared/`, `worker/` or `content/`. This is routing and screens only.
- Update `README.md`, `MORNING.md`, `DRILL.md` and `BUILD_SPEC.md` wherever they still describe the auto-made "Aina", the drop into letters, the picker or "Add a child".
- Typecheck, `npm test` green, build, commit (name the files in `git add`, never `-A`), push, deploy to **both** hosts as in `MORNING.md`.
- **Check on the live site in a private window at 375px:** the first visit from Try it now to the result screen, the demo class back arrow, every back arrow on the way, and a second Try it now going straight into reading.
