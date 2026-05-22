const fp = require("fastify-plugin");
const mongoose = require("mongoose");

module.exports = fp(async (fastify, opts) => {
  try {
    const uri = opts.MONGODB_URI;
    if (!uri) {
      throw new Error("MONGODB_URI was not provided in the plugin options");
    }
    await mongoose.connect(uri);
    fastify.decorate("mongoose", mongoose);
    fastify.log.info("MONGODB connected !");
  } catch (err) {
    fastify.log.error(err);
    throw new Error("Failed to connect to MongoDB");
  }
});
