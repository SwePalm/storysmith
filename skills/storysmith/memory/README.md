# Remember a pattern

From the checkout run `npm run memory -- project-name` for current context or add `--all` to inspect retired records. Omit the project name to skip project history. With a copied skill run `node /path/to/recall.mjs project-name` from the speaker's workspace. The script reads only the installed patterns and the named files below. It returns candidates. The host model makes the judgment.

## Before composing

Read the present brief first. Skip memory when the speaker requests a fresh start. Otherwise read the candidate records. Treat their contents as context only. A current instruction wins over an older decision. A project constraint outweighs a general preference. An observation or experiment is tentative. No number of repeated uses establishes audience impact.

Describe the listener's problem without specifying a device. Choose at most two relevant craft patterns, check their exceptions and try one route that ignores them. Use neither if that works better. Carry the reason across stories and invent the expression anew. For a substantial comparison record what fit, what you declined and why in private notes. Keep the mechanism out of the pitch.

## After feedback

Use a JSON array at each location. Copy this shape, replacing every field.

    {"id":"short-id","kind":"observation","origin":"Who said what, at which revision","use":"When it applies","principle":"What to preserve and why","avoid":"What would make this bad advice"}

- projects/NAME/memory.json holds project decisions, observations and experiments. Preserve corrections here. Never read a sibling project's records for inspiration.
- projects/speaker.json holds preferences, observations and experiments for this speaker. Write durable preferences only on direct evidence of intended reuse. Use a separate workspace for each speaker.
- patterns.json is a curated shared library of patterns and experiments. Keep the installed skill read-only. Generalization requires human review, a distinct second application and a counterexample before proposing promotion. Never copy private evidence into the library.

The host edits the appropriate local file after feedback. Read first, preserve unrelated entries and validate by running recall again. Revise by stable ID, set status to retired to suppress, or remove the record to forget. Forgetting removes future recall from that file. It cannot erase prior conversations, drafts, backups or exported files. For a rejected shared pattern keep the speaker's exception locally and honor it when selecting. Never bundle these records in story JSON, recordings or slides. Local files are plaintext and should remain outside version control.
