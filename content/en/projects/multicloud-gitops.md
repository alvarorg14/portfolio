## Overview

For my master’s thesis, I worked on a self-service path from requesting a REST API repository to running the application in Kubernetes. The demonstration spans AWS and Azure and uses Git to record changes to the platform.

## Problem

A new service needs a repository, a repeatable build, and somewhere to run. When those steps are handled independently by request, the resulting workloads can differ in ways that make deployment and troubleshooting harder.

## My role

I worked on the thesis platform and documented how developers could request a new service and follow its changes through repository setup and deployment. The public organization preserves the shared academic work.

## Solution

A repository request selects a service template. Terraform-backed GitHub infrastructure changes go through a pull request. The Spring Boot template gives the API a build and quality-check starting point, including unit and integration tests. On AWS, the EKS workload repository organizes Helm and Argo CD configuration into test and production environments. The Azure path keeps service and Argo CD configuration for AKS in its own workload repository.

## Decision

I used Git changes as the interface between steps. For example, a new EKS application can require a database change and a workload change. Separate pull requests make the order visible to reviewers. Once workload configuration lands, Argo CD can reconcile it with the cluster.

## Trade-off

Repeatable templates and explicit environment configuration make it easier to inspect what a service will receive. Each repository also adds a review and coordination boundary. A cross-repository change can require multiple approvals and the right merge order. The cloud-specific repositories preserve differences between EKS and AKS that the developer-facing request can abstract.

## Limitations

This was an academic demonstration. The repositories show the delivery workflow and its environment configuration. They provide no basis for claims about production usage or operational performance.

## Evidence

- [Repository request and service templates](https://github.com/unir-tfm-devops/infra-github/blob/main/README.md)
- [Spring Boot template and test setup](https://github.com/unir-tfm-devops/spring-boot-template/blob/main/README.md)
- [EKS test and production workload structure](https://github.com/unir-tfm-devops/eks-workloads/blob/main/README.md)
- [AKS workload repository](https://github.com/unir-tfm-devops/aks-workloads/blob/main/README.md)
