<template>
  <NuxtRouteAnnouncer />
  <NuxtPage />
</template>

<style>
:root {
  color-scheme: light dark;
}

html,
body,
#__nuxt {
  min-height: 100%;
}

body {
  margin: 0;
  background: #f9fdf6;
}

@media (prefers-color-scheme: dark) {
  body {
    background: #0b1416;
  }
}
</style>
