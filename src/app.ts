import express from 'express'
import { requestLogger, notFound, errorHandler } from './shared/middleware.js'
import { urlsRouter } from './modules/urls/urls.router.js'
import { authRouter } from './modules/auth/auth.router.js'

const app = express()

app.use(express.static('public'))
app.use(requestLogger)
app.use(express.json())

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.use('/auth', authRouter)
app.use(urlsRouter)

app.use(notFound)
app.use(errorHandler)

export default app
