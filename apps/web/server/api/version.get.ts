export default defineEventHandler(() => {
  const commit = process.env.RAILWAY_GIT_COMMIT_SHA || process.env.APP_COMMIT_SHA || null
  return { commit }
})
