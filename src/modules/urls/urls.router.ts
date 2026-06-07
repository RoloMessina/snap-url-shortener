import { Router } from 'express'
import { createUrl, findByCode, listUrls, deleteUrl } from './urls.service.js'
import { authenticate } from '../../shared/authenticate.js'

export const urlsRouter = Router()

urlsRouter.post('/urls', authenticate, (req, res, next) => {
  try {
    const { url } = req.body as { url?: string }
    if (!url) {
      res.status(400).json({ error: 'url is required' })
      return
    }
    try {
      new URL(url)
    } catch {
      res.status(400).json({ error: 'url must be a valid URL' })
      return
    }
    res.status(201).json(createUrl(url, req.user!.id))
  } catch (err) {
    next(err)
  }
})

urlsRouter.get('/urls', (_req, res, next) => {
  try {
    res.json(listUrls())
  } catch (err) {
    next(err)
  }
})

urlsRouter.delete('/urls/:code', authenticate, (req, res, next) => {
  try {
    deleteUrl(req.params.code, req.user!.id)
    res.status(204).end()
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === 'Short URL not found') {
        res.status(404).json({ error: err.message })
        return
      }
      if (err.message === 'Forbidden') {
        res.status(403).json({ error: 'You do not own this URL' })
        return
      }
    }
    next(err)
  }
})

// /:code must be registered after /urls so literal routes take priority
urlsRouter.get('/:code', (req, res, next) => {
  try {
    const found = findByCode(req.params.code)
    if (!found) {
      res.status(404).json({ error: 'Short URL not found' })
      return
    }
    res.redirect(301, found.originalUrl)
  } catch (err) {
    next(err)
  }
})
