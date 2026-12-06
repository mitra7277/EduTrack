import Branch from '../models/Branch.model.js';
import mongoose from 'mongoose';

const dbCheck = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ success: false, message: 'Database unavailable. Please try again shortly.' });
    return false;
  }
  return true;
};

export const getBranches = async (req, res) => {
  if (!dbCheck(res)) return;
  try {
    const filter = req.query.all === 'true' ? {} : { isActive: true };
    const branches = await Branch.find(filter).sort({ name: 1 });
    res.status(200).json({ success: true, branches });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addBranch = async (req, res) => {
  if (!dbCheck(res)) return;
  try {
    const { name, fullName, description } = req.body;
    if (!name || !fullName) {
      return res.status(400).json({ message: 'name and fullName are required' });
    }
    const branch = await Branch.create({ name: name.toUpperCase(), fullName, description });
    res.status(201).json({ success: true, message: 'Branch created', branch });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Branch already exists' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateBranch = async (req, res) => {
  if (!dbCheck(res)) return;
  try {
    const { fullName, description, isActive } = req.body;
    const update = {};
    if (fullName !== undefined) update.fullName = fullName;
    if (description !== undefined) update.description = description;
    if (isActive !== undefined) update.isActive = isActive;

    const branch = await Branch.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!branch) return res.status(404).json({ message: 'Branch not found' });
    res.status(200).json({ success: true, message: 'Branch updated', branch });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteBranch = async (req, res) => {
  if (!dbCheck(res)) return;
  try {
    const branch = await Branch.findByIdAndDelete(req.params.id);
    if (!branch) return res.status(404).json({ message: 'Branch not found' });
    res.status(200).json({ success: true, message: 'Branch deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
