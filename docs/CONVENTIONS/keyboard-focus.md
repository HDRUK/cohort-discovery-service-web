# Keyboard focus

Everything a mouse user can do should work with only a keyboard, and keyboard users need to see where they are on the page (WCAG 2.1.1 and 2.4.7). This page covers how CDS shows focus, and what to watch for when adding controls.

## How focus is shown

`@hdruk/ui` turns off MUI's ripple on every `ButtonBase` component, and the ripple was MUI's only focus cue for tabs, checkboxes, switches, sort labels and text buttons. CDS also removes `@hdruk/ui`'s own focus ring on buttons and chips (it came in with the `@hdruk/ui` 1.11 upgrade, most likely to keep Gateway styling out of CDS).

So `src/config/theme.ts` adds CDS's own outline, `focusOutline(theme)`: `2px solid` in `secondary.main`, offset by 2px. It's applied in the theme to:

| Where | Selector | Covers |
| --- | --- | --- |
| `MuiButtonBase` root | `.Mui-focusVisible` | buttons, icon buttons, tabs, checkboxes, switches, sort labels, list and menu items, clickable chips |
| `MuiChip` root | `:focus-visible` | chips that are focusable only for their tooltip |
| `MuiSelect` `standard` slot | `:focus-visible` | borderless selects, such as the tables' "Rows per page" |

Outlined text fields and selects already show focus through their border, so they don't get the outline.

### On blue backgrounds

The outline is `secondary.main`, so it disappears on anything filled with that blue. The standalone header bar (`DefaultHeaderBar`) and the selected top menu tab (`TopMenuTabs`) switch it to `secondary.contrastText` (white). Do the same for any new control on a `secondary.main` background.

### Where the outline gets clipped

Tab bars are a fixed height and MUI's `Tabs` scroller hides overflow, so an outline outside a tab loses its top and bottom. `MuiTab` in the theme draws it inside the tab instead (`outlineOffset: -4`). Table cells hide overflow too, so `MuiTableCell` does the same for checkboxes in tables, inside their padding. Query Structure rows (`HierarchyItem`) touch each other, so a selected row's background covered the outline of the focused row above it. They draw it inside the row too.

### Why not turn the ripple back on

Turning the ripple back on would also bring back the click animation on every button, tab and menu item. `@hdruk/ui` turned it off for all products, so that's a design decision rather than an accessibility fix. MUI's focus ripple is also a faint, semi-transparent tint, which is unlikely to meet the 3:1 contrast that focus indicators need (WCAG 1.4.11), and it's an animation that doesn't respect reduced motion settings. A solid outline passes clearly, and it matches `@hdruk/ui`'s own focus style (also an outline) and the one CDS already used on contained and icon buttons.

If you make something else focusable, like a `Card` or a `div` with `tabIndex={0}`, give it the same outline:

```ts
"&:focus-visible": (theme: Theme) => focusOutline(theme),
```

`operatorCardSx` in `RuleWrapper.styles.ts` is an example.

## Controls that appear on hover

A control that only appears on mouse hover can't be reached with Tab. If it's only mounted on hover (for example inside a `Collapse` with `unmountOnExit`), it isn't in the page at all until then.

Show it when focus is inside its block too. `RuleWrapper` does this for the drag and delete buttons: `onFocus` and `onBlur` on the block set `hasFocus`, which shows the buttons alongside the hover state. Focus events bubble, so a group's buttons also appear while focus is in one of its rules, which is how groups are reached.

Only keyboard focus counts. A click also focuses whatever was clicked, and focus stays there after the mouse leaves, so mouse users would see the buttons stuck open. `onPointerDown` sets a ref that is cleared on the next tick, and `onFocus` ignores focus that arrives while it's set. Mouse users get the hover-only behaviour, and keyboard users get buttons that stay visible while focus is inside the block. `:focus-visible` can't be used for this check, because browsers treat a clicked text input as focus-visible.

The check only covers focus that follows straight after a press. Focus that arrives later still counts as keyboard focus, such as the right-click menu handing focus back to the block once its closing animation ends. That's hidden for now, as the buttons already stay open after the right-click menu because the menu stops `onMouseLeave` from firing. If that's fixed, track the last input type across the page instead (a `pointerdown` or `keydown` listener on `document`), so focus that arrives later after a click is ignored too.

The block needs something focusable inside it for this to work. Rules have the term search or their concept, but AND/OR blocks have nothing, so their card is a tab stop itself (`tabIndex={0}`, `role="group"` and the block's name as `aria-label`).

## Drag handles and other buttons

dnd-kit's `listeners` include a `keydown` handler that treats Space and Enter as "pick up". Only spread `attributes` and `listeners` on the drag handle: on any other button they stop Space and Enter from clicking it. The rule delete button had them by mistake, so it couldn't be used with a keyboard.

Keyboard dragging works on the handle: Space to pick up, arrow keys to move, Space to drop, Escape to cancel.

## Things that are focusable by accident

- **Collapsed panels.** A `SwimLane` with `size={0}` is still rendered, so its controls stayed in the Tab order while invisible. `SwimLane` is now `inert` while collapsed.
- **Charts.** MUI X charts attach a `blur` listener to the chart's `<svg>`, and Chrome makes an `<svg>` with focus listeners focusable. The collection health charts pass `tabIndex={-1}`, as they can't be used with a keyboard (keyboard navigation isn't turned on) and their totals are summarised in text below them. If a chart ever needs keyboard access, turn on `enableKeyboardNavigation` and give it a `title` instead.
- **dnd-kit wrappers.** dnd-kit's `attributes` give the element `tabIndex="0"` and `role="button"`, so it's a tab stop even when its `DndContext` has no `KeyboardSensor` and the keyboard can't drag it. The Query Structure (`HierarchyItem`) only drags with a mouse, so its wrapper sets `tabIndex={-1}`. Its radio does too, as the row selects the item as well, leaving one stop per item.
- **Scroll containers.** Chrome makes a scrollable element focusable when nothing inside it is. If an empty or zero-size scroll area becomes a tab stop, take it out of the layout or make it `inert`.

## Testing

Unit tests for focus styles live in `src/config/__tests__/themeFocus.test.tsx`, and the rule block keyboard tests in `QueryBuilder.test.tsx`.

jsdom only applies styles from the `.Mui-focusVisible` class, not the `:focus-visible` pseudo-class, so the chip and select outlines can't be unit tested. jsdom also doesn't implement `inert` or Chrome's svg focus behaviour. Check those in a real browser by tabbing through the page.

Automated checks only see what's on the page when it loads. Anything that appears on hover, after a search or inside a menu needs checking by hand.
