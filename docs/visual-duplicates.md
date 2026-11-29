# Same job, different look: for the owner to decide

The front-end plan merges what the web apps copied from each other. Files that were exactly
alike are shared already (the measure "files copied between web apps" is 0). What follows does
the same job in two or more apps but looks or reads differently, so merging it means picking one
look. Nothing here was changed; each line says what differs. Say which way each should go (or
leave it as it is) and it is merged that way.

| What | Where | What differs |
|---|---|---|
| Stat strip (the row of figures on a dashboard) | admin, console | Admin stretches a last cell that is alone in its row across the whole row; the console leaves it half width |
| Page header | admin, console | Admin puts what a page is for behind an ⓘ beside the title; the console writes it as a line under the title |
| Date picker | admin, console | Admin's button is the small size; the console's the normal size |
| Live preview of the customer site | admin, console | Icon spacing in its buttons, and the reload button's word ("Reload page" / "Reload") |
| Logo clean-up (making an uploaded logo usable on light and dark) | admin, console | Only formatting; the same behaviour and look as far as the code shows |
| Phone preview | admin, console | Admin's is a smaller preview (73 lines); the console's draws more of the customer's screen (217) |
| Order age colour (an order waiting) | till, admin | The till colours a warning amber; admin uses the theme's warning colour (the rule, 2 and 3 minutes, is now one) |
| Confirm dialog | admin, till | The till's has two thumb-sized buttons and closes before the action runs; admin's is the standard alert dialog |
| Brand mark (the business's logo or initial) | admin, customer site | Staff surfaces draw the initial ink on paper; the customer site draws it on the brand colour (on purpose: the staff apps keep the neutral theme) |
| Theme switch | admin, customer site | Admin: a menu; customer site: a three-way sliding track on the settings page |
| Language switch | admin, customer site | Admin: a menu that also flips direction; customer site: a two-way track, hidden for a one-language business |
| Platform badge (Talabat's mark on an order) | admin, till | The same mark and fallback; admin's file also holds the reject-reason picker (small buttons), the till's picks its reasons elsewhere |
| Rate picker (single / multi) | admin, till | Admin's sits in a grid with an icon on each option; the till's stacks the options in a column, sized for a thumb, each with its price |
| Shift report | admin, till | The same figures; the till's is laid out as it prints (X and Z), admin's as a page with closed-shift rows |
| Counter customer's app link | admin, till | Both show the one-time link as a QR and a WhatsApp message; the wording and layout differ |
| Branch gate (waiting for the branch before anything loads) | admin, till, kitchen | The same logic; only what it says while waiting differs per app |
