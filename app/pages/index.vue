<script setup lang="ts">
import homepage from '#build/homepage'
</script>

<template>
  <div>
    <HeroSection
      :profile="homepage.profile"
      :current-employer="homepage.currentEmployer"
    />
    <FeaturedProjects :projects="homepage.projects" />
    <OpenSourceSection
      v-if="homepage.contributions.length"
      :contributions="homepage.contributions"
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
