<script setup lang="ts">
import homepage from '#build/homepage'

useSeoMeta({
  title: `${homepage.profile.displayName} — ${homepage.profile.headline.join(', ')}`,
  description: `${homepage.profile.displayName} is a platform engineer building Kubernetes platforms, automating software delivery and working on AI infrastructure at ${homepage.currentEmployer}.`,
})
</script>

<template>
  <div>
    <HeroSection
      :profile="homepage.profile"
      :current-employer="homepage.currentEmployer"
    />
    <FeaturedProjects
      :projects="homepage.projects"
      :repositories-url="homepage.profile.links.repositories"
    />
    <ProfileSections
      :experience="homepage.experience"
      :education="homepage.education"
      :certifications="homepage.certifications"
      :about="homepage.profile.about"
      :links="homepage.profile.links"
    />
  </div>
</template>
