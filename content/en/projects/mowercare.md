## Overview

I built MowerCare around the work of servicing robotic lawn mower installations. A field team can follow an issue from creation to assignment and see changes in the mobile app. The service API and mobile client serve employees across separate organizations.

## Problem

When a technician is assigned a service issue, the app needs to show the right history and reach the right employee. An organization boundary must hold even when somebody addresses the API directly. A mobile client also needs a useful notification record when device push is unavailable.

## My role

I built the Spring Boot and React Native application around organization-scoped issue tracking, API-enforced roles and an in-app notification inbox.

## Solution

An employee opens an issue in the mobile app and selects an assignee from their organization. The API checks that the organization in the request matches the authenticated organization, then applies the permissions for the employee’s role. Issue mutations can record a notification event and its recipients, which the app reads through the inbox API. When enabled on the server, Firebase Cloud Messaging can also deliver a push notification.

## Decision

I kept recipient and read state in the API and made push optional. A technician can return to the in-app inbox after missing a push or using a deployment with no push configured. The server continues applying organization scope when it resolves issue and notification records.

## Trade-off

The inbox requires durable event and recipient records and an API for reading them. Push adds another integration, plus device registration and delivery behavior to manage. The client also needs to present an employee’s available actions while the server enforces the underlying access rules.

## Limitations

MowerCare serves employees of service organizations. It is separate from my undergraduate project on remote mower monitoring, scheduling and control. Push depends on server configuration and device support.

## Evidence

- [Tenant isolation and the notification pipeline](https://github.com/alvarorg14/mowercare/blob/main/docs/architecture.md)
- [Admin and Technician permissions](https://github.com/alvarorg14/mowercare/blob/main/docs/rbac-matrix.md)
