import type { FastifyInstance } from "fastify";

import { db } from "../db/client.js";
import { LinksRepository } from "../repositories/links-repository.js";
import { LinksController } from "../controllers/links-controller.js";
import { LinksService } from "../services/links-service.js";

export async function linksRoutes(app: FastifyInstance) {
  const linksRepository = new LinksRepository(db);
  const linksService = new LinksService(linksRepository);
  const linksController = new LinksController(linksService);

  app.post("/links", linksController.create);
  app.get("/links", linksController.list);
  app.delete("/links/:id", linksController.remove);
  app.get("/links/export", linksController.exportCsv);
  app.get("/:shortCode", linksController.redirect);
}
