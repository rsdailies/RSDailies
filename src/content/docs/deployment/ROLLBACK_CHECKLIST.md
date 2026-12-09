---
title: Rollback Checklist
description: Safe, reversible procedure for backing out a Dailyscape release.
---

## Trigger

Rollback when a release causes a broken canonical route, data-loss risk, unusable controls, failed profile sync, or a sustained accessibility/security regression. Record the symptom, first observed time, affected release, and evidence before changing state.

## Procedure

1. Freeze the release and identify the last known-good deployment and commit.
2. Confirm the failing behavior against the deployed build and preserve privacy-safe logs.
3. Promote the last known-good immutable deployment through the hosting provider's normal rollback flow.
4. Do not reset or rewrite the working tree to recover a deployment; rollback the deployment artifact instead.
5. Smoke-test every canonical route, profile API status path, navigation menu, timer, and custom-task flow.
6. Confirm persisted profile data remains readable and that no migration was partially applied.
7. Keep the failed artifact and incident notes for diagnosis, then open a follow-up fix with a regression test.

## Recovery gate

Do not redeploy the failed change until `npm run verify:full`, the live smoke checks, and the new regression test pass. If a data migration is involved, require a tested forward migration and an explicit recovery plan before reopening the release.
