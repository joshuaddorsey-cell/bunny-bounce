# Bunny Bounce — first release preparation

## Identity

- Store title: Bunny Bounce: Carrot Quest (approved by the owner)
- Phone display name: Bunny Bounce
- Android application ID and Apple bundle ID: `com.josh.bunnybounce`
- Android: 1.0.0 / version code 1. Apple: 1.0 / build 3.
- Category: Games / Casual (Apple secondary: Action)
- Business model prepared: free, no ads, no purchases
- Apple subtitle: Little bunny. Big adventures.
- Google short description: Hop across bouncy balls, collect carrots, and dodge birds in eight gardens.

## Description

Meet a little bunny with a big appetite for adventure.

Hop across colorful bouncy balls, collect floating carrots, and explore eight increasingly tricky gardens. You control both jump height and forward speed. Make a careful leap, land on the next ball, and keep your run going. Miss a ball and it is time for another try!

- Eight short levels with wider gaps, smaller targets, and bigger height changes.
- Flying birds to avoid in later levels. Rest safely on a ball and choose your moment.
- Classic mode with an aiming path and landing target.
- Hard mode with no guides: trust your timing and your hop.
- Carrot points, landing points, and bonuses for time spent hopping.
- Separate local best scores and level unlocks for each mode.
- Optional original music and independently controlled sound effects.
- Play offline. No ads, accounts, or in-app purchases.

Six successful landings complete a level. Reach Moonlight Summit and see how far your bunny can go.

## Keywords (Apple)

bunny,rabbit,jump,hop,carrot,ball,platform,casual,offline,arcade

## Review notes draft

No login is required. The app bundles all game assets and fonts and works offline. Start in Classic or Hard mode, choose an unlocked level, and tap Let's bounce. Adjust Height and Speed using the sliders; tap Hop to jump. Holding and dragging the game/button is an alternative input. Six landings unlock the next level. Birds appear in levels 5–8. A perched bunny is safe from birds. The game saves only local progress and scores. No ads, analytics, purchases, user-generated content, or sensitive permissions.

## Disclosure preparation

Native app: no developer-collected data, tracking, advertising, account creation, purchases, chat, user content, gambling, or realistic violence. Local progress is on-device only. Email support is user-initiated outside the game. Review the final store questionnaires against the shipped binary rather than blindly copying answers. The final age rating is assigned by each store's questionnaire.

Public privacy/support pages are in `dist/privacy.html` and `dist/support.html`. Use their verified public hosting URLs in store records. The private preview URL is not a substitute for public support pages.

## Release status — December 4, 2026

- Apple app 6843200085: build 3 submitted, **Waiting for Review**. Automatic release after approval is enabled. Published privacy label: Data Not Collected. Verified native iPhone/iPad screenshots uploaded. Free distribution configured; China mainland excluded.
- Google Play app 4973234547960393629: signed version code 1 **published to Closed testing — Alpha**. Publishing overview confirms publication December 4. Listing and app-content declarations completed.
- Closed-test access is configured for testers-community@googlegroups.com across 177 countries/regions and the rest of world. Live testing link: https://play.google.com/apps/testing/com.josh.bunnybounce. Verified invitation displays the correct game, developer, testing group, and Become a tester button.
- Tester recruitment: Bunny Bounce posted December 4 in Testers Community using the 60-credit Community Testing plan. Balance changed from 200 to 140 Moons. Listing verified in community feed and App Details, with controls/testing instructions. Initial count: 0 testers. Service advertises 12 testers within 36 hours; that is not a verified recruitment count or a production-access guarantee.
- Public policies: https://joshuaddorsey-cell.github.io/bunny-bounce/privacy.html and https://joshuaddorsey-cell.github.io/bunny-bounce/support.html.
- Native verification passed: https://github.com/joshuaddorsey-cell/bunny-bounce/actions/runs/47464613536. Eleven gameplay tests, iPhone/iPad simulator launches and rendered gameplay, unsigned device release compilation, and privacy resources checked.
- Signed Apple build 3 upload passed: https://github.com/joshuaddorsey-cell/universe-lab/actions/runs/47464636192. Isolated Bunny release workflow uses existing signing secrets; unrelated app code was not changed.

Apple review approval and Google production eligibility remain external gates. Google distribution is a closed test, not public production release. A continuous eligible closed test and Google's production-access decision are still required.
