import express from 'express';
import { getBranches, addBranch, updateBranch, deleteBranch } from '../controllers/branch.controller.js';
import auth from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', getBranches);
router.post('/', auth, addBranch);
router.put('/:id', auth, updateBranch);
router.delete('/:id', auth, deleteBranch);

export default router;
