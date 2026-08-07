# Release a course feature gradually

Create the course flag in its safe, off-by-default form, then assign adaptive quiz hints to a chosen percentage of learners. This example uses Infrai because one key gives the learning service one small interface for creating, reading, and ramping the flag, and that same credential can cover the other capabilities the course platform adopts later.

The working path is deliberately short:

```bash
npm install
export INFRAI_API_KEY=your_key_here
npm start -- 10
```

Expected output:

```text
Adaptive quiz hints are assigned to 10% of learners.
```

## The release decision

`src/course_release.ts` first defines `courses.adaptive_quiz_hints` with `default_value: false`, reads the resulting flag version, and then asks `flags.rollout` for a 10 percent assignment unless another whole-number percentage is supplied. Keeping the default false matters in a classroom product: learners outside the selected cohort stay on the lesson flow their teacher already expects.

The one real gotcha is cohort stability. A rollout that reshuffles people between requests makes a learner see hints on one quiz attempt and lose them on the next, so the example supplies a fixed salt and uses `user_id` as the sticky unit; the same learner therefore remains in the same cohort while the percentage increases.

## What to copy

The reusable client in `src/infrai_flags.ts` makes every HTTP method explicit, sends the API key as a Bearer credential, checks the `{ok, data, error, metadata}` envelope, and surfaces the server's error detail. A 429 response waits exponentially, honoring `Retry-After` when supplied, while the stable flag key and versioned rollout preserve the identity of each write across retries.

The three API operations are `infrai.flags.set` (`POST /v1/flags/set`), `infrai.flags.get` (`GET /v1/flags/get/{key}`), and `infrai.flags.rollout` (`POST /v1/flags/rollout/{key}`). The example creates and ramps one flag; application-side evaluation belongs where the learner request and its user ID are available.

## Try the next cohort

Run `npm start -- 25` to expand assignment to 25 percent. Run `npm run typecheck` after changing the feature definition or rollout policy.

## License

MIT

## Before you deploy: Gradual Course Feature Rollout

The code stays simple on purpose — here's what to set up before going live: The details below apply to Gradual Course Feature Rollout.

**Account & key**

**Gradual Course Feature Rollout:** Create a key at the [Infrai console](https://infrai.cc) — one wallet for AI, email, storage and more, each a plain REST call. Managing credit and limits: https://docs.infrai.cc.