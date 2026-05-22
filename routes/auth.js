const authController = require("../controllers/authController.js");

const registerSchema = {
  body: {
    type: "object",
    required: ["name", "email", "password", "country"],
    properties: {
      name: { type: "string" },
      email: { type: "string", format: "email" },
      password: { type: "string", minLength: 8 },
      country: { type: "string" },
    },
  },
};

const loginSchema = {
  body: {
    type: "object",
    required: ["email", "password"],
    properties: {
      email: { type: "string", format: "email" },
      password: { type: "string" },
    },
  },
};

const forgotPasswordSchema = {
  body: {
    type: "object",
    required: ["email"],
    properties: {
      email: { type: "string", format: "email" },
    },
  },
};

const resetPasswordSchema = {
  body: {
    type: "object",
    required: ["newPassword"],
    properties: {
      newPassword: { type: "string", minLength: 8 },
    },
  },
};

module.exports = async function (fastify, opts) {
  fastify.post("/register", { schema: registerSchema }, authController.register);
  fastify.post("/login", { schema: loginSchema }, authController.login);
  fastify.post("/forgot-password", { schema: forgotPasswordSchema }, authController.forgotPassword);
  fastify.post("/reset-password/:token", { schema: resetPasswordSchema }, authController.resetPassword);
  fastify.post(
    "/logout",
    { preHandler: [fastify.authenticate] },
    authController.logout
  );
};
