## Overview

I built ReviewForge to put pull requests from selected GitHub repositories within reach of one dashboard. The interesting part was keeping the list of accessible repositories current while avoiding unnecessary API calls during everyday browsing.

## Problem

Signing in with GitHub identifies a person. Browsing pull requests also needs separately scoped access to the repositories the person can use through an installation. That set can change when an organization adds a repository or removes the GitHub App.

## My role

I built the Nuxt application around GitHub sign-in, installation linking and pull request browsing. I used PostgreSQL to retain the relationships the application needs to connect a signed-in user with installations and repositories.

## Solution

A user signs in and selects repositories through the GitHub App installation flow. The application links the installation to that user and synchronizes the repository list. Installation and repository lifecycle webhooks keep that list up to date. When a user opens a repository, the server fetches its pull requests using installation-scoped access.

## Decision

I used a short-lived server cache for pull request lists. An open or closed filter on a repository can be revisited without making the same request to GitHub each time. Pull request lists are retrieved on demand. PostgreSQL holds the user, installation and repository relationships.

## Trade-off

A newly opened or closed pull request can take time to appear in a cached list. A shorter cache lifetime improves freshness and increases the volume of requests to GitHub. Installation webhooks address a separate concern: which repositories should be available to browse.

## Limitations

The published v1 browsing contract covers sign-in, installation access, lifecycle updates and listing pull requests. The repository also contains an opt-in, manually triggered Cursor review panel. The README’s broader roadmap should be read separately from the verified browsing flow and that manual integration.

## Evidence

- [Installation access and webhook setup](https://github.com/alvarorg14/reviewforge/blob/main/docs/CONFIGURATION.md)
- [Pull request browsing and roadmap](https://github.com/alvarorg14/reviewforge/blob/main/README.md)
- [Manually triggered review panel](https://github.com/alvarorg14/reviewforge/blob/d772a7051dbd7c51ae274109803f459eea2fcdf0/app/components/AiReviewPanel.vue)
