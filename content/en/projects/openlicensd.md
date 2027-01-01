## Overview

I built OpenLicensd for software teams that want to issue and validate licenses on infrastructure they control. It brings the admin interface and the client API into one service, with PostgreSQL holding the license state.

## Problem

A software vendor needs a way to issue a key, associate it with the right product, and decide whether a client can use it later. The same service has to support routine work such as inspecting a license or changing its expiration without requiring direct database edits.

## My role

I built the Go service, embedded the Nuxt admin UI, and packaged the application for Helm deployment. I kept the admin workflow separate from the API contract that licensed clients call.

## Solution

An administrator defines products and license policies, then issues keys through the UI or API. A client submits a validation request against the service. PostgreSQL gives the Go service a durable place to keep products, policies, and license records. The Helm chart packages the service for Kubernetes and accepts a PostgreSQL connection.

## Decision

I embedded the UI in the Go binary so an operator can deploy a single application artifact. The admin interface and API move through the same release, and the operator can place them behind the same ingress. The database remains a separate service with its own backup and upgrade schedule.

## Trade-off

Self-hosting gives the vendor control over where validation requests and license records go. It also makes that team responsible for TLS, PostgreSQL recovery, availability and upgrades. If a client validates during startup, for example, the client application needs an explicit policy for a timeout or service outage.

## Limitations

Validation depends on a reachable online service. Applications that require offline, signed license validation need a different design. The deployment guide documents available packaging options and operational prerequisites.

## Evidence

- [Deployment options and Helm configuration](https://github.com/alvarorg14/openlicensd/blob/main/docs/deployment.md)
