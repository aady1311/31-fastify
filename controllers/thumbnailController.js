const Thumbnail = require("../models/thumbnail.js");
const path = require("path");
const fs = require("fs").promises;
const { pipeline } = require("stream");
const util = require("util");
const pipelineAsync = util.promisify(pipeline);

exports.createThumbnail = async (request, reply) => {
  try {
    const parts = request.part();
    let fields = {};
    let imagePath;

    for await (const part of parts) {
      if (part.file) {
        const filename = `${Date.now()}-${part.filename}`;
        imagePath = `/uploads/thumbnails/${filename}`;
        const saveTo = path.join(
          __dirname,
          "..",
          "uploads",
          "thumbnails",
          filename
        );
        await pipelineAsync(part.file, require("fs").createWriteStream(saveTo));
      } else {
        fields[part.fieldname] = part.value;
      }
    }

    const thumbnail = new Thumbnail({
      user: request.user.id,
      videoName: fields.videoName,
      version: fields.version,
      image: imagePath,
      paid: fields.paid === "true",
    });

    await thumbnail.save();
    reply.code(201).send(thumbnail);
  } catch (err) {
    request.log.error(err);
    return reply.internalServerError("An error occurred while creating the thumbnail.");
  }
};

exports.getThumbnails = async (request, reply) => {
  try {
    const thumbnails = await Thumbnail.find({ user: request.user.id });
    reply.send(thumbnails);
  } catch (err) {
    request.log.error(err);
    return reply.internalServerError("An error occurred while fetching thumbnails.");
  }
};

exports.getThumbnail = async (request, reply) => {
  try {
    //validate it first
    const thumbnail = await Thumbnail.findOne({
      _id: request.params.id,
      user: request.user.id,
    });
    if (!thumbnail) {
      return reply.notFound("Thumbnail not found");
    }
    reply.send(thumbnail);
  } catch (err) {
    request.log.error(err);
    return reply.internalServerError("An error occurred while fetching the thumbnail.");
  }
};

exports.updateThumbnail = async (request, reply) => {
  try {
    const updatedData = request.body;
    const thumbnail = await Thumbnail.findByIdAndUpdate(
      { _id: request.params.id, user: request.user.id },
      updatedData,
      { new: true }
    );
    if (!thumbnail) {
      return reply.notFound("Thumbnail not found");
    }
    reply.send(thumbnail);
  } catch (err) {
    request.log.error(err);
    return reply.internalServerError("An error occurred while updating the thumbnail.");
  }
};

exports.deleteThumbnail = async (request, reply) => {
  try {
    const thumbnail = await Thumbnail.findByIdAndDelete({
      _id: request.params.id,
      user: request.user.id,
    });
    if (!thumbnail) {
      return reply.notFound("Thumbnail not found");
    }

    const filepath = path.join(__dirname, "..", path.basename(thumbnail.image));
    try {
      await fs.unlink(filepath);
    } catch (unlinkErr) {
      // Log the error but don't block the response, as the DB record is already deleted.
      request.log.error(`Failed to delete thumbnail file: ${filepath}`, unlinkErr);
    }

    reply.send({ message: "Thumbnail deleted" });
  } catch (err) {
    request.log.error(err);
    return reply.internalServerError("An error occurred while deleting the thumbnail.");
  }
};

exports.deleteAllThumbnails = async (request, reply) => {
  try {
    const thumbnails = await Thumbnail.find({ user: request.user.id });

    await Thumbnail.deleteMany({ user: request.user.id });

    for (const thumbnail of thumbnails) {
      const filepath = path.join(__dirname, "..", path.basename(thumbnail.image));
      try {
        await fs.unlink(filepath);
      } catch (unlinkErr) {
        request.log.error(`Failed to delete thumbnail file during bulk delete: ${filepath}`, unlinkErr);
      }
    }
    reply.send({ message: "All thumbnails deleted" });
  } catch (err) {
    request.log.error(err);
    return reply.internalServerError("An error occurred while deleting all thumbnails.");
  }
};
