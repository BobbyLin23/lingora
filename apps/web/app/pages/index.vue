<template>
  <div class="home">
    <main class="home__card">
      <h1 class="home__brand">
        <svg
          class="home__logo"
          viewBox="0 0 28 28"
          width="30"
          height="30"
          aria-hidden="true"
          focusable="false"
        >
          <path
            class="book"
            d="M14 5.2C11.7 3.8 8.6 3.4 5.5 4.1v16.1c3.1-.7 6.2-.3 8.5 1.1 2.3-1.4 5.4-1.8 8.5-1.1V4.1c-3.1-.7-6.2-.3-8.5 1.1Z"
          />
          <path
            class="book"
            d="M14 5.2v16.1M7.2 9.2c1.4-.2 2.7 0 3.9.6M7.2 13c1.4-.2 2.7 0 3.9.6M16.9 9.8c1.2-.6 2.5-.8 3.9-.6M16.9 13.6c1.2-.6 2.5-.8 3.9-.6"
          />
          <circle class="spark" cx="21" cy="7" r="2.1" />
        </svg>
        <span>Lingora</span>
      </h1>
      <p class="home__lede">
        Turn what you already read into English you can use without prompting.
      </p>
    </main>
  </div>
</template>

<style scoped>
.home {
  --home-bg: #f9fdf6;
  --home-surface: #f4f9f0;
  --home-text: #0b0d0b;
  --home-border: rgba(11, 13, 11, 0.13);
  --home-link: #2365b6;
  box-sizing: border-box;
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: var(--home-bg);
  color: var(--home-text);
  font-family:
    -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', 'FreeSans',
    'Noto Sans', 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei', Arial, sans-serif,
    'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji';
}

.home__card {
  width: min(100%, 28rem);
  box-sizing: border-box;
  padding: clamp(24px, 6vw, 40px);
  border: 1px solid var(--home-border);
  border-radius: 14px;
  background: var(--home-surface);
}

.home__brand {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 18px;
  font-size: 22px;
  font-weight: 650;
  line-height: 1.2;
  letter-spacing: -0.01em;
}

.home__logo {
  flex: none;
  color: var(--home-text);
}

.book {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.spark {
  fill: var(--home-link);
}

.home__lede {
  margin: 0;
  font-size: 17.5px;
  line-height: 1.55;
}

@media (prefers-color-scheme: dark) {
  .home {
    --home-bg: #0b1416;
    --home-surface: #0e181a;
    --home-text: #f6fff5;
    --home-border: rgba(246, 255, 245, 0.14);
    --home-link: #7ab0f2;
  }
}
</style>
