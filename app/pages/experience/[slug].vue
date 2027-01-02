<script setup lang="ts">
import loaders from '#build/role-loaders'
import { experienceCatalogPath, rolePath } from '#shared/content/paths'
import type { RoleDetail } from '#shared/content/background'

definePageMeta({ key: (route) => route.path })

const role = await useBackgroundDetail<RoleDetail>(loaders, rolePath)
</script>

<template>
  <BackgroundDetail
    :title="role.title"
    :affiliation="role.employer"
    :start="role.start"
    :end="role.end"
    :overview="role.overview"
    :back="{ path: experienceCatalogPath, label: 'All experience' }"
  >
    <template #intro>
      <ul
        class="portfolio-meta portfolio-tags"
        aria-label="Technologies"
        role="list"
      >
        <li v-for="technology in role.technologies" :key="technology">
          {{ technology }}
        </li>
      </ul>
    </template>
    <section>
      <h2 class="portfolio-heading">What I worked on</h2>
      <ul class="background-list">
        <li v-for="responsibility in role.work" :key="responsibility">
          {{ responsibility }}
        </li>
      </ul>
    </section>
    <section>
      <h2 class="portfolio-heading">{{ role.example.heading }}</h2>
      <p v-for="paragraph in role.example.paragraphs" :key="paragraph">
        {{ paragraph }}
      </p>
    </section>
    <section
      v-if="role.independentWork.length"
      class="portfolio-card background-related"
    >
      <h2 class="portfolio-heading">Related independent work</h2>
      <ul role="list">
        <li v-for="project in role.independentWork" :key="project.slug">
          <p>{{ project.context }}</p>
          <PortfolioDestination
            :href="project.path"
            class="portfolio-text-link"
          >
            {{ project.title }}
            <UIcon name="lucide:arrow-right" aria-hidden="true" />
          </PortfolioDestination>
        </li>
      </ul>
    </section>
    <BackgroundNeighbors kind="role" :neighbors="role.neighbors" />
  </BackgroundDetail>
</template>
