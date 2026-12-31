import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validateBody, validateUuidParams } from '../../middleware/validate.js';
import { requireTpoPermission } from '../tpo/tpo.routes.js';
import {
  createDepartmentMemberSchema,
  createHigherEdResourceSchema,
  createRuleDocumentSchema,
  createTrainingProgramSchema,
  createTrainingResourceSchema,
  updateDepartmentMemberSchema,
  updateHigherEdResourceSchema,
  updateRuleDocumentSchema,
  updateTrainingProgramSchema,
} from './tpo-info.schemas.js';
import {
  addTrainingResource,
  createDepartmentMember,
  createHigherEdResource,
  createRuleDocument,
  createTrainingProgram,
  deleteDepartmentMember,
  deleteHigherEdResource,
  deleteRuleDocument,
  deleteTrainingProgram,
  deleteTrainingResource,
  listManagedDepartmentMembers,
  listManagedHigherEd,
  listManagedRules,
  listManagedTrainings,
  setRulePublished,
  setTrainingStatus,
  updateDepartmentMember,
  updateHigherEdResource,
  updateRuleDocument,
  updateTrainingProgram,
} from './tpo-info.service.js';

export const tpoInfoRouter = Router();

tpoInfoRouter.use(authenticate);

// 1. T&P Department Structure
const structurePerm = requireTpoPermission('canManageDepartmentStructure');

tpoInfoRouter.get('/department-structure', structurePerm, async (_req, res, next) => {
  try {
    const items = await listManagedDepartmentMembers();
    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

tpoInfoRouter.post(
  '/department-structure',
  structurePerm,
  validateBody(createDepartmentMemberSchema),
  async (req, res, next) => {
    try {
      const item = await createDepartmentMember(req.body, req.user!.id, req.user!.role, req.ip);
      res.status(201).json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  }
);

tpoInfoRouter.patch(
  '/department-structure/:id',
  structurePerm,
  validateUuidParams('id'),
  validateBody(updateDepartmentMemberSchema),
  async (req, res, next) => {
    try {
      const item = await updateDepartmentMember(
        req.params.id,
        req.body,
        req.user!.id,
        req.user!.role,
        req.ip
      );
      res.json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  }
);

tpoInfoRouter.delete(
  '/department-structure/:id',
  structurePerm,
  validateUuidParams('id'),
  async (req, res, next) => {
    try {
      await deleteDepartmentMember(req.params.id, req.user!.id, req.user!.role, req.ip);
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);

// 2. Rules & Regulations
const rulesPerm = requireTpoPermission('canManageRules');

tpoInfoRouter.get('/rules', rulesPerm, async (_req, res, next) => {
  try {
    const items = await listManagedRules();
    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

tpoInfoRouter.post(
  '/rules',
  rulesPerm,
  validateBody(createRuleDocumentSchema),
  async (req, res, next) => {
    try {
      const item = await createRuleDocument(req.body, req.user!.id, req.user!.role, req.ip);
      res.status(201).json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  }
);

tpoInfoRouter.patch(
  '/rules/:id',
  rulesPerm,
  validateUuidParams('id'),
  validateBody(updateRuleDocumentSchema),
  async (req, res, next) => {
    try {
      const item = await updateRuleDocument(
        req.params.id,
        req.body,
        req.user!.id,
        req.user!.role,
        req.ip
      );
      res.json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  }
);

tpoInfoRouter.post(
  '/rules/:id/publish',
  rulesPerm,
  validateUuidParams('id'),
  async (req, res, next) => {
    try {
      const item = await setRulePublished(req.params.id, true, req.user!.id, req.user!.role, req.ip);
      res.json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  }
);

tpoInfoRouter.post(
  '/rules/:id/unpublish',
  rulesPerm,
  validateUuidParams('id'),
  async (req, res, next) => {
    try {
      const item = await setRulePublished(
        req.params.id,
        false,
        req.user!.id,
        req.user!.role,
        req.ip
      );
      res.json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  }
);

tpoInfoRouter.delete(
  '/rules/:id',
  rulesPerm,
  validateUuidParams('id'),
  async (req, res, next) => {
    try {
      await deleteRuleDocument(req.params.id, req.user!.id, req.user!.role, req.ip);
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);

// 3. Training & Skill Development
const trainingsPerm = requireTpoPermission('canManageTrainings');

tpoInfoRouter.get('/trainings', trainingsPerm, async (_req, res, next) => {
  try {
    const items = await listManagedTrainings();
    res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
});

tpoInfoRouter.post(
  '/trainings',
  trainingsPerm,
  validateBody(createTrainingProgramSchema),
  async (req, res, next) => {
    try {
      const item = await createTrainingProgram(req.body, req.user!.id, req.user!.role, req.ip);
      res.status(201).json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  }
);

tpoInfoRouter.patch(
  '/trainings/:id',
  trainingsPerm,
  validateUuidParams('id'),
  validateBody(updateTrainingProgramSchema),
  async (req, res, next) => {
    try {
      const item = await updateTrainingProgram(
        req.params.id,
        req.body,
        req.user!.id,
        req.user!.role,
        req.ip
      );
      res.json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  }
);

tpoInfoRouter.post(
  '/trainings/:id/publish',
  trainingsPerm,
  validateUuidParams('id'),
  async (req, res, next) => {
    try {
      const item = await setTrainingStatus(
        req.params.id,
        'PUBLISHED',
        req.user!.id,
        req.user!.role,
        req.ip
      );
      res.json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  }
);

tpoInfoRouter.post(
  '/trainings/:id/archive',
  trainingsPerm,
  validateUuidParams('id'),
  async (req, res, next) => {
    try {
      const item = await setTrainingStatus(
        req.params.id,
        'ARCHIVED',
        req.user!.id,
        req.user!.role,
        req.ip
      );
      res.json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  }
);

tpoInfoRouter.delete(
  '/trainings/:id',
  trainingsPerm,
  validateUuidParams('id'),
  async (req, res, next) => {
    try {
      await deleteTrainingProgram(req.params.id, req.user!.id, req.user!.role, req.ip);
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);

tpoInfoRouter.post(
  '/trainings/:id/resources',
  trainingsPerm,
  validateUuidParams('id'),
  validateBody(createTrainingResourceSchema),
  async (req, res, next) => {
    try {
      const item = await addTrainingResource(
        req.params.id,
        req.body,
        req.user!.id,
        req.user!.role,
        req.ip
      );
      res.status(201).json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  }
);

tpoInfoRouter.delete(
  '/trainings/:id/resources/:resId',
  trainingsPerm,
  validateUuidParams('id', 'resId'),
  async (req, res, next) => {
    try {
      await deleteTrainingResource(
        req.params.id,
        req.params.resId,
        req.user!.id,
        req.user!.role,
        req.ip
      );
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);

// 4. Higher Education Information (LOR & NOR Coming Soon)
const higherEdPerm = requireTpoPermission('canManageHigherEd');

tpoInfoRouter.get('/higher-education', higherEdPerm, async (_req, res, next) => {
  try {
    const data = await listManagedHigherEd();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

tpoInfoRouter.post(
  '/higher-education',
  higherEdPerm,
  validateBody(createHigherEdResourceSchema),
  async (req, res, next) => {
    try {
      const item = await createHigherEdResource(req.body, req.user!.id, req.user!.role, req.ip);
      res.status(201).json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  }
);

tpoInfoRouter.patch(
  '/higher-education/:id',
  higherEdPerm,
  validateUuidParams('id'),
  validateBody(updateHigherEdResourceSchema),
  async (req, res, next) => {
    try {
      const item = await updateHigherEdResource(
        req.params.id,
        req.body,
        req.user!.id,
        req.user!.role,
        req.ip
      );
      res.json({ success: true, data: { item } });
    } catch (err) {
      next(err);
    }
  }
);

tpoInfoRouter.delete(
  '/higher-education/:id',
  higherEdPerm,
  validateUuidParams('id'),
  async (req, res, next) => {
    try {
      await deleteHigherEdResource(req.params.id, req.user!.id, req.user!.role, req.ip);
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  }
);
