# Tò He Craft v2 — Local / cloud coordination

This is a coordination-only branch. Do not merge it into main. No credentials, session captures, personal paths, player content, or raw logs belong here.

## Current owner decision: silent, full-frame opening
Four edge-to-edge images only: kneading, mixing color, shaping on a bamboo stick, finished tò he. No titles, captions, bottom text area, subtitles, narration, place names or visible menu inside the film. Mode choice and optional voice happen afterward. Use Motion/framer-motion already present in the repo to animate a few flat layers with CSS perspective, matching anchor shapes between scenes; no new dependency or full 3D renderer for the art. Keep proof of asset licensing and reduce motion with simple still cuts. The earlier storyboard text layout is superseded.

## Direction and handoff
- Illustrated 2D opening about the art of tò he: rice dough and color, crafting by hand, details on a bamboo stick, the finished figures, then both modes. Do not name Xuân La, a village or any specific place of origin in the intro, subtitle, art text or narration. No embedded video, WebGL or Three.js in the opening.
- Voice direction after the intro only: permitted synthetic narration must sound conversational in Vietnamese. Make two short readings from an already available voice source using similar loudness, with distinct pacing. Keep natural clause breaks and accurate Vietnamese pronunciation, especially tò he. No imitation of a real person, no new paid provider, and no robotic device voice as a silent fallback; captions are the fallback. Label audio as unapproved until heard and reviewed.
- Challenge: timed order after Ready and recipe hints. Free: no timer and freedom to mix colors/add accessories. Preserve existing saved formats. Next: retained figurines, virtual coins and opt-in sharing.
- One writer per slice; visual storyboard and gameplay are isolated. QA and Stitch suggest and check without writing to either branch. A pending visual or gameplay slice is not assigned a second writer until the previous dispatch is confirmed settled or fenced.
- Read LOCAL-STATUS.json for verified worker/commit state from the Windows publisher. An offline publisher means the report is stale, not that a worker failed. Read CLOUD-STATUS.md for current visual design and review state when available.
- Review handoff needs exact candidate/base commit, touched area, tests and preview evidence; never force-push, auto-merge, publish production, or ship an untested result. When a provider reports a hard quota stop, preserve the worktree and latest commit; let independent work continue. Resume the same slice with one existing authorized worker when safe. Never rotate accounts to evade a limit or buy quota automatically.
