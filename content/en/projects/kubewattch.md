## Overview

A power reading describes a moment. I built KubeWattch to turn readings from smart plugs into a periodic account of consumption and estimated cost, using Kubernetes to manage the collectors and report schedules.

## Problem

Keeping a separate configuration for each device, Prometheus target, and reporting job gets harder as devices are added. A useful report also needs to distinguish incomplete measurements from periods with genuinely low consumption.

## My role

I built the Go operator with Kubebuilder and separated the reconciliation, collection and reporting responsibilities. I used namespaced resources to give the operator a concrete definition of a device and of the report to produce.

## Solution

An EnergyDevice resource describes a Tapo device and its polling configuration. Its collector exposes measurements for Prometheus. An EnergyReport selects devices and declares when to deliver a report. A scheduled Job queries Prometheus and sends estimated consumption, cost and coverage to Telegram.

## Decision

I made the collector and the report schedule owned Kubernetes workloads. Changing a device's configuration or report schedule updates the desired state, and reconciliation applies that state to the corresponding workload. The reporting Job uses its scheduled timestamp for the reporting window, so a late start does not move the period the report is meant to cover.

## Trade-off

The declarative interface gives an operator a consistent way to add devices and inspect state. It also adds a controller, permissions and workload lifecycle to operate. Reliable reporting still depends on device polling, Prometheus samples, job execution, and the external delivery channel.

## Limitations

KubeWattch is early-stage. The public README records live Tapo hardware validation as pending. Reported costs are estimates based on a tariff and available measurements. Additional device providers and report destinations are future work.

## Evidence

- [Controller ownership and reporting windows](https://github.com/alvarorg14/kubewattch/blob/main/docs/architecture.md)
