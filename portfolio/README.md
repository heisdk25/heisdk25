# Dikesh Patel · Portfolio

![Desktop preview showing the animated name, code rain, music player and CV button](assets/hero.jpg)

This snapshot captures the Framer Home page on 23 December 2026. It includes the React source, three responsive layouts, gallery content and image copies. Framer renders the page. The JSON files document the canvas and bindings for reference and comparison. They do not provide a one-click import or a standalone website.

## Source guide

| File | Purpose |
| --- | --- |
| [NameShuffle.tsx](Portfolio/NameShuffle.tsx) | Alternates between Dikesh and heisDk. Its named export `PortfolioTools` controls the theme, music player, scroll effects and CV download. |
| [CodeRain.tsx](Portfolio/CodeRain.tsx) | Draws the ASCII background in the introduction. |
| [ProjectArc.tsx](Portfolio/ProjectArc.tsx) | Renders the interactive project list from project records and fallback items. |
| [Home](framer/home.json) | Stores the page metadata, navigation, component settings and seven sections for desktop, tablet and phone. |
| [Styles](framer/styles.json) | Contains the seven color tokens and four text styles. |
| [Collections](framer/collections.json) | Contains four projects, two photographs and two design placeholders with their field definitions. |
| [Asset map](assets/index.json) | Maps Framer image references to the six local image copies. The WebP and SVG originals have JPEG and PNG previews here. |

## Working in Framer

Use the existing Portfolio project to preview or edit the site. The three files under `Portfolio/` mirror the Framer code paths. Keep the default exports and the named `PortfolioTools` export when syncing changes. Framer supplies React, React DOM, Framer and Framer Motion.

Check the page at 1200, 810 and 390 pixels. Test the project controls with the keyboard, switch themes and reload, open and close the music player, and check the CV download. Changes committed here do not automatically sync to Framer.

## Requests and authentication

The portfolio has no visitor login or application backend. The page reads and writes the `dk.theme` preference in local storage. Opening the music player loads a Spotify or YouTube embed using public media IDs. Selecting CV fetches the [Framer-hosted PDF](https://framerusercontent.com/assets/1roeipuD0Ig1dU5ehLFi3HtyAMI.pdf), checks its PDF signature and creates a temporary download URL. If the request fails, the browser opens the PDF link directly.

The components do not collect passwords or issue session tokens. The profile repository’s [snake animation workflow](../.github/workflows/snake.yml) uses GitHub’s Actions token to update the `output` branch. The portfolio does not access that token.
