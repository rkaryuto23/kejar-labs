# Reading a prototype

How the skills that build from a spec (`/to-eng`, `/to-tickets`, `/implement`, `/implement-spec`) read `prototype/index.html`. The prototype's HTML is the approved record of the UI ([ADR 0002](../../../docs/adr/0002-approved-prototype-is-its-html.md)): read the markup, not a picture of it.

- **States:** each `<section data-state="id">` inside `<main>` is one screen state; its `aria-label` (and the matching button in the bar) is the state's name. All of them are in the file, even the hidden ones. They are in story order.
- **Flows:** an element with `data-go="id"` leads to state `id`: that is a transition the UI must have (a button, a link, a submit).
- **Copy:** the text is the approved Indonesian copy. Use it verbatim in the product, labels, empty states and errors included. Don't translate or reword it; if it reads wrong, raise it with the spec's owner.
- **Components:** class names are Pixels classes (`kp-…` components, text styles, tokens as `var(--…)`). In a code repo, use the matching Pixels React component or class, not a look-alike. `prototype-check` guarantees each class exists in Pixels (a warning on an approved spec means Pixels changed since: check with the developer).
- **Not the product:** the bar with `data-prototype-states` (state buttons, the **Tema gelap** toggle), the classes the page styles itself under "Prototype controls" (`proto-…`, `screen`), and the page's `<script>`. Those are how the reviewer clicks through; build none of them.
- **Data:** names, numbers and dates in a state are examples, chosen to show the state (many rows, a long name, zero). Build for the cases they show, not for those values.
- **Not in the prototype** (validation rules, loading behaviour, permissions): `prd.md` and `eng.md` decide. If the three disagree, stop and ask; don't pick one.
