---
name: review-interface
description: Inspect and refine a rendered web interface. Use for visual review, responsive layout problems, comparison with design references, and verification of user-visible changes in a browser.
---

# Review an interface

## Establish the baseline

- Identify the product intent, the user’s main task, and the scope of the review. Read the project guidance, theme, and relevant components. Look at nearby screens to understand the visual language. Use supplied references to clarify intent and identify meaningful decisions they leave open.
- Run the app with its documented commands. Open the intended route with the right theme, locale, and data state. Use existing fixtures or mocks when a state needs to be reproduced. Wait for the relevant content, fonts, and images before capturing it.
- Identify the available appearance modes. Inspect light and dark schemes when affected. For preference changes, verify live system updates, explicit overrides, and persistence after reloading.
- Use the browser tools already available or the project’s existing Playwright setup. With Playwright installed, use its screenshot command for a simple baseline. For flows requiring input or navigation, use an interactive browser or the existing Playwright API to reach the state first.

```sh
mkdir -p artifacts/visual
npm exec -- playwright screenshot --viewport-size="1440,1000" --full-page http://localhost:5173/ artifacts/visual/desktop-before.png
npm exec -- playwright screenshot --viewport-size="390,844" --full-page http://localhost:5173/ artifacts/visual/mobile-before.png
```

Adapt the URL and output directory to the project. Use a viewport capture when first-screen priority or fixed elements matter. Open and examine the captured images with an available viewer such as the agent’s image-viewing tool. When image inspection is unavailable, report that limit and verify what you can through the browser.

## Evaluate and refine

- Check whether the primary content and action read clearly. Look for concrete issues with alignment, spacing, typography, contrast, line breaks, cropping, and consistency with nearby screens. At narrow widths and relevant breakpoints, look for clipping, horizontal scroll, and controls that become hard to reach.
- Check localized labels and content where length, formatting, or reading direction can affect layout. Exercise relevant states such as loading, empty, error, and success. For interactive changes, check keyboard operation, focus, and accessible names. Use the project’s accessibility checks when available.
- Capture affected menus, dropdowns, popovers, and dialogs while open. Inspect placement, clipping, overlap, contrast, selection, and visible focus. Check dismissal and focus restoration.
- Describe the issue you observed and its effect on users. When a fix is in scope, make the smallest change that resolves the issue at the right level. Use existing components and native theme controls. Reserve global changes for problems shared across screens.

## Revalidate and report

- Capture and inspect the result using the same viewport, locale, theme, and data state. Check a nearby breakpoint or related screen if the change could affect it. Verify interactions separately and run the project checks relevant to the change.
- Report findings, fixes, the sizes, locales, modes and states checked, and paths to the baseline and final captures. State any limits of the verification.
