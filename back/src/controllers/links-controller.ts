import { z } from "zod";
import type { FastifyReply, FastifyRequest } from "fastify";

import {
  DuplicateShortCodeError,
  LinkNotFoundError,
  type LinksService
} from "../services/links-service.js";

const createLinkBodySchema = z.object({
  originalUrl: z.string().url(),
  shortCode: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .optional()
});

const idParamsSchema = z.object({
  id: z.string().uuid()
});

const redirectParamsSchema = z.object({
  shortCode: z.string().min(1)
});

export class LinksController {
  constructor(private readonly linksService: LinksService) {}

  create = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = createLinkBodySchema.parse(request.body);
      const link = await this.linksService.create(body);

      return reply.status(201).send(link);
    } catch (error) {
      if (error instanceof DuplicateShortCodeError) {
        return reply.status(409).send({ message: "Short code already exists" });
      }

      if (error instanceof z.ZodError) {
        return reply.status(400).send({ message: "Invalid request body", issues: error.issues });
      }

      throw error;
    }
  };

  list = async (_request: FastifyRequest, reply: FastifyReply) => {
    const links = await this.linksService.list();
    return reply.send({ links });
  };

  remove = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { id } = idParamsSchema.parse(request.params);
      await this.linksService.remove(id);

      return reply.status(204).send();
    } catch (error) {
      if (error instanceof LinkNotFoundError) {
        return reply.status(404).send({ message: "Link not found" });
      }

      if (error instanceof z.ZodError) {
        return reply.status(400).send({ message: "Invalid link id", issues: error.issues });
      }

      throw error;
    }
  };

  redirect = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { shortCode } = redirectParamsSchema.parse(request.params);
      const originalUrl = await this.linksService.redirect(shortCode, {
        ip: request.ip,
        userAgent: request.headers["user-agent"],
        referer: request.headers.referer
      });

      return reply.redirect(originalUrl, 302);
    } catch (error) {
      if (error instanceof LinkNotFoundError) {
        return reply.status(404).send({ message: "Link not found" });
      }

      if (error instanceof z.ZodError) {
        return reply.status(400).send({ message: "Invalid short code", issues: error.issues });
      }

      throw error;
    }
  };

  exportCsv = async (_request: FastifyRequest, reply: FastifyReply) => {
    const csv = await this.linksService.exportCsv();

    return reply
      .header("Content-Type", "text/csv; charset=utf-8")
      .header("Content-Disposition", 'attachment; filename="brevly-links.csv"')
      .send(csv);
  };
}
