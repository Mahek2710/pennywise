import express from 'express'
import { getAllStocks, getStockBySymbol } from '../controllers/stocksController.js'

const router = express.Router()

router.get('/all', getAllStocks)
router.get('/:symbol', getStockBySymbol)

export default router

