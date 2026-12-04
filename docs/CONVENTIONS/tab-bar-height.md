# Tab bar height

Every tab bar built with `TabsShell` is `TAB_BAR_HEIGHT` (40px) tall, whatever its tabs contain. Opening a query result tab, which adds a close button, must not change the height of the dashboard bar.

## One height, three elements

`TAB_BAR_HEIGHT` lives in `TabsShell.styles.ts`. The default styles there set it on all three elements of the bar:

| Element       | Style                                    | Why it needs setting                                                                                                                |
| ------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Header `Box`  | `tabHeaderSx`                            | the bar's outer box                                                                                                                 |
| MUI Tabs root | `tabListSx` (`minHeight`, `height`)      | MUI gives it `minHeight: 48`                                                                                                        |
| Each Tab      | `tabSx` (`minHeight`, `height`, `py: 0`) | MUI gives it `minHeight: 48`, or `72` when a tab has both an icon and a label, and the tabs in a row all stretch to the tallest one |

Don't set one of these heights on its own. Before this rule the header was 40px, the Tabs root 48px and each tab as tall as its content. Opening a result tab made every tab about 50px tall, which moved the labels down and clipped the bottom of the bar.

## What fits in a tab

A tab has no vertical padding, so its content can be up to 40px tall. MUI's Tab is `border-box` with `overflow: hidden`, so anything taller is clipped instead of making the bar taller. The close button on a result tab is 24px: a `fontSize="small"` icon (20px) with 2px padding.

A tab label is always one line. MUI's Tab sets `whiteSpace: normal`, so a label wider than MUI's `maxWidth: 360` would otherwise wrap onto a second line and be clipped. `TabsShell` puts the label text in its own span with `whiteSpace: nowrap` and `textOverflow: ellipsis`, so a long label ends in "…". The close button has `flexShrink: 0` so a long label never squashes it.

## Loading tabs

A tab with `loading: true` shows a placeholder bar instead of its label, like the inline skeleton in `QueryHistoryTitle`. The bar is a `Skeleton variant="text"`, so it's one line tall, and its width is the fixed `TAB_LABEL_SKELETON_WIDTH` (120px), so it doesn't change between renders.

The label stays a string and is still rendered, hidden with MUI's `visuallyHidden`, so screen readers hear it and the close button's name (`Close <label>`) still makes sense. The tab is marked `aria-busy="true"` while it loads. Keep `label` a `string`: a React element would still compile in `Close ${label}`, but the button would be named "Close [object Object]".

A result tab is loading until its query arrives, and its label meanwhile is `Result: Loading…` (`resultTab` in `dashboardTabs.ts`). Don't fall back to the query's pid: it's too long for a tab and means nothing to the user.

## Indicators

MUI draws the selected tab's indicator with `position: absolute` inside the scroller. When the tabs scroll horizontally, the scroller has `overflowY: hidden`, so anything drawn below its bottom edge is clipped.

- Position an indicator with `bottom` (or `top: 0`), never with a pixel `top` offset.
- To draw it **below** the tabs, make the header and the Tabs root `TAB_BAR_HEIGHT` plus the indicator's height, and anchor the indicator with `bottom: 0`. The tabs themselves stay `TAB_BAR_HEIGHT` tall. `help/layout.tsx` does this:

```ts
const INDICATOR_HEIGHT = 2;
const HELP_BAR_HEIGHT = TAB_BAR_HEIGHT + INDICATOR_HEIGHT;

tabHeaderSx={{ height: HELP_BAR_HEIGHT }}
tabListSx={{
  minHeight: HELP_BAR_HEIGHT,
  height: HELP_BAR_HEIGHT,
  "& .MuiTabs-indicator": { top: "auto", bottom: 0, height: INDICATOR_HEIGHT },
}}
```

## Testing layout

These are the first Cypress specs in the repo that measure components:

- `cypress/e2e/dashboard/tab-bar.cy.ts` checks the bar and every tab are `TAB_BAR_HEIGHT` tall, with and without a result tab open, and that the close button fits inside its tab. It also checks a result tab is marked busy and its placeholder is one line while its query loads (by delaying the response with `cy.intercept`) and with a very wide query name (by rewriting the response).
- `cypress/e2e/help/help-tabs.cy.ts` checks the Help underline starts below the selected tab and is not clipped.

Other layout fixes, such as [table loading skeletons](table-skeleton-layout.md), are tested in Jest by checking the style values the code sets. That doesn't work here. Jest's jsdom does not lay out the page, and this bug came from how CSS behaves (MUI's minimum heights, tabs stretching to the tallest, overflow clipping), not from a wrong value. Only a real browser can show the height a tab ends up with, or whether something is clipped.

Use Jest for set style values and behaviour, and Cypress when the check is about rendered size or clipping. Each spec has its own small `rectOf` helper. Move it into `cypress/support/commands.ts` if a third layout spec needs it.
