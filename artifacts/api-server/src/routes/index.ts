import { Router, type IRouter } from "express";
import healthRouter from "./health";
import listingsRouter from "./listings";
import tradesRouter from "./trades";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(listingsRouter);
router.use(tradesRouter);
router.use(adminRouter);

export default router;
