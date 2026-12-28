<template>
  <div class="home">
    <main class="home__card">
      <h1 class="home__brand">
        <UiBrandMark :size="30" />
        <span>Lingora</span>
      </h1>
      <p class="home__lede">
        Turn what you already read into English you can use without prompting.
      </p>
      <div class="home__actions">
        <UiButton to="/workspace" variant="primary">Open workspace shell</UiButton>
        <UiButton to="/design-system" variant="outline">Open design system</UiButton>
      </div>
    </main>
  </div>
</template>

<style scoped>
.home {
  box-sizing: border-box;
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: var(--bg);
  color: var(--text);
}

.home__card {
  width: min(100%, 28rem);
  box-sizing: border-box;
  padding: clamp(24px, 6vw, 40px);
  border: 1px solid var(--border);
  border-radius: var(--radius-2xl);
  background: var(--surface);
}

.home__brand {
  display: flex;
  align-items: center;
  gap: var(--space-2-5);
  margin: 0 0 var(--space-4-5);
  font-size: var(--text-title-lg);
  font-weight: var(--fw-display);
  line-height: 1.2;
  letter-spacing: -0.01em;
}

.home__lede {
  margin: 0 0 var(--space-4);
  color: var(--text-soft);
  font-size: var(--text-reading);
  line-height: 1.55;
}

.home__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>
