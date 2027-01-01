## Overview

Two local volumes on the same node can report the same filesystem totals even if only one of them is filling the disk. I built the exporter to make it possible to see which claim is growing and how much room is left on the filesystem it shares with other workloads.

## Problem

A PersistentVolume can declare a capacity without imposing a quota on its directory. Comparing a claim's measured usage with that number tells you how large the directory is relative to the spec. It cannot tell you when the next write will fail.

## My role

I implemented the Go exporter and its Kubernetes deployment. I designed the Prometheus metrics around the questions I would ask during a storage incident: which claim is growing, which filesystem is under pressure, and how recent is the measurement?

## Solution

A DaemonSet runs a collector on each node. It discovers eligible bound local and hostPath volumes for that node and measures allocated blocks under each volume directory. Prometheus receives the declared PV capacity, per-claim usage and health, and backing-filesystem capacity and inode gauges. The filesystem gauges are deduplicated when several claims share the same accounting domain.

## Decision

I kept declared capacity, measured usage, and available filesystem space in separate metrics. For example, an alert on low filesystem availability can identify an urgent shared-storage problem. The per-claim measurements then help identify a growing directory. A claim can still be below its declared capacity when that alert fires.

## Trade-off

Directory measurement means walking the filesystem and tracking visited inodes. Large directory trees and concurrent scans increase I/O and memory use. Longer intervals reduce that cost and make measurements older. Collection duration and health metrics help an operator pick a cadence and recognize stale samples.

## Limitations

Discovery covers eligible local and hostPath directory volumes. Raw block volumes, general CSI discovery, and a complete inventory of node filesystems are outside the exporter’s scope. Filesystem availability can change as other workloads write to the same disk.

## Evidence

- [Storage metrics and filesystem accounting](https://github.com/alvarorg14/local-pvc-exporter#storage-metrics)
