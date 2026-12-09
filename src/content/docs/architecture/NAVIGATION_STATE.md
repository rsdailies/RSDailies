---
title: Navigation state
description: State ownership and transition rules for Dailyscape navigation controls.
---

## State flow

```mermaid
flowchart TD
    Route[Canonical route] --> Astro[Astro page definition]
    Astro --> Dashboard[Dashboard game + sections]
    Dashboard --> Navbar[Navbar controls]
    Navbar --> Menu[Profile / Resources / Settings menu]
    Menu -->|open| Focus[Capture opener and move focus into surface]
    Focus -->|Escape / outside click / action| Close[Close surface]
    Close --> Restore[Restore focus to opener]
    Dashboard --> Tracker[Tracker store]
    Tracker --> Storage[Profile-scoped storage]
    Storage -->|storage event| Tracker
```

## Invariants

- Canonical routes select a game and page through the page registry; menus do not own route selection.
- A menu or modal has one open owner at a time and closes on Escape or an outside interaction where supported.
- Closing a menu or modal returns focus to the control that opened it when that control is still connected.
- Tracker mutations are profile-scoped and are persisted through the storage service rather than directly from view components.
